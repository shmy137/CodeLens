const LINE = (code) => code.split(/\r?\n/);

const isBlank = (line) => line.trim() === "" || line.trim().startsWith("//");
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lit = (raw) => {
  const s = raw.trim();
  if (/^-?\d+(\.\d+)?$/.test(s)) return s;
  if (s === "true" || s === "false" || s === "null" || s === "undefined") return s;
  const m = s.match(/^["'`](.*)["'`]$/);
  if (m) return JSON.stringify(m[1]);
  return JSON.stringify(s);
};

const parseDecl = (line) => {
  const m = line.match(/^\s*(var|let|const)\s+([A-Za-z_$][\w$]*)\s*(?:=\s*(.+?))?;?\s*(?:\/\/.*)?$/);
  if (!m) return null;
  return { kind: m[1], name: m[2], init: m[3] };
};
const parseAssign = (line) => {
  const m = line.match(/^\s*([A-Za-z_$][\w$]*)\s*=\s*(.+?);?\s*(?:\/\/.*)?$/);
  if (!m) return null;
  return { name: m[1], value: lit(m[2]) };
};
const parseFn = (line) => {
  const m = line.match(/^\s*function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{?\s*$/);
  if (!m) return null;
  return { name: m[1], params: m[2].split(",").map((p) => p.trim()).filter(Boolean) };
};
const parseFor = (line) => {
  const m = line.match(/^\s*for\s*\(\s*(var|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+?)\s*;\s*([A-Za-z_$][\w$]*)\s*([<>]=?)\s*(.+?)\s*;\s*([A-Za-z_$][\w$]*)\+\+\s*\)\s*\{?\s*$/);
  if (!m) return null;
  return { kind: m[1], name: m[2], init: Number(m[3]), limit: Number(m[6]), op: m[5] };
};
const parseWhile = (line) => {
  const m = line.match(/^\s*while\s*\(\s*([A-Za-z_$][\w$]*)\s*([<>]=?)\s*(.+?)\s*\)\s*\{?\s*$/);
  if (!m) return null;
  return { name: m[1], op: m[2], limit: Number(m[3]) };
};
const parseConsole = (line) => {
  const m = line.match(/^\s*console\.log\((.*)\)\s*;?\s*(?:\/\/.*)?$/);
  if (!m) return null;
  return m[1].split(",").map((p) => p.trim()).filter(Boolean);
};

const findLine = (lines, re, from = 0) => {
  for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i + 1;
  return 1;
};

function traceHoistLike(code) {
  const lines = LINE(code);
  const items = [];
  lines.forEach((line, idx) => {
    const fn = parseFn(line);
    if (fn) return items.push({ ...fn, type: "fn", line: idx + 1 });
    const d = parseDecl(line);
    if (d) return items.push({ ...d, type: "decl", line: idx + 1 });
  });
  if (!items.length) return null;
  const globals = {};
  for (const it of items) {
    if (it.type === "fn") globals[it.name] = "ƒ";
    else if (it.kind === "var") globals[it.name] = "undefined";
    else globals[it.name] = "TDZ";
  }
  const steps = [{ line: 1, note: `Creation phase: function declarations are hoisted fully, \`var\` becomes undefined, and \`let/const\` stay in the TDZ until initialized.`, scopes: [{ name: "Global", vars: { ...globals } }] }];
  lines.forEach((line, idx) => {
    const ln = idx + 1;
    if (isBlank(line) || parseFn(line) || line.trim() === "}") return;
    const args = parseConsole(line);
    if (args) {
      const reads = args.filter((a) => globals[a] !== undefined);
      const tdz = reads.find((a) => globals[a] === "TDZ");
      if (tdz) {
        steps.push({ line: ln, note: `Line ${ln}: \`${tdz}\` is accessed while still in the TDZ, so this throws a ReferenceError.`, scopes: [{ name: "Global", vars: { ...globals } }] });
        return;
      }
      steps.push({ line: ln, note: `Line ${ln}: reads ${reads.length ? reads.map((a) => `\`${a}\``).join(", ") : "values"} from the current scope.`, scopes: [{ name: "Global", vars: { ...globals } }] });
      return;
    }
    const d = parseDecl(line);
    if (d) {
      const value = d.init ? lit(d.init) : d.kind === "const" ? "undefined" : "undefined";
      if (d.init) {
        globals[d.name] = lit(d.init);
        steps.push({ line: ln, note: `Line ${ln}: \`${d.name}\` is initialized to ${globals[d.name]}.`, scopes: [{ name: "Global", vars: { ...globals } }] });
      } else if (d.kind === "var" && globals[d.name] === "undefined") {
        steps.push({ line: ln, note: `Line ${ln}: \`${d.name}\` was already hoisted as undefined.`, scopes: [{ name: "Global", vars: { ...globals } }] });
      } else {
        globals[d.name] = value;
        steps.push({ line: ln, note: `Line ${ln}: \`${d.name}\` is initialized.`, scopes: [{ name: "Global", vars: { ...globals } }] });
      }
      return;
    }
    const a = parseAssign(line);
    if (a && globals[a.name] !== undefined) {
      globals[a.name] = a.value;
      steps.push({ line: ln, note: `Line ${ln}: \`${a.name}\` is assigned ${a.value}.`, scopes: [{ name: "Global", vars: { ...globals } }] });
    }
  });
  return steps.length ? steps : null;
}

function traceForLoop(code) {
  const lines = LINE(code);
  const forLine = lines.find((l) => parseFor(l));
  const info = forLine && parseFor(forLine);
  if (!info) return null;
  const forLn = findLine(lines, /^\s*for\s*\(/);
  const bodyLn = findLine(lines, /console\.log|setTimeout/, forLn);
  const isLet = info.kind === "let";
  const limitOk = (i) => (info.op === "<" ? i < info.limit : info.op === "<=" ? i <= info.limit : i < info.limit);
  const max = info.limit + 3;
  const vals = [];
  for (let i = info.init; limitOk(i) && vals.length < max; i++) vals.push(i);
  const steps = [{ line: forLn, note: isLet ? "With `let`, each loop iteration gets its own binding." : "With `var`, there is one shared binding for the whole loop.", scopes: [{ name: "Global", vars: isLet ? {} : { [info.name]: "undefined" } }] }];
  if (isLet) {
    const children = [];
    for (const i of vals) {
      children.push({ name: `Iteration ${i}`, vars: { [info.name]: String(i) }, badge: "own i" });
      steps.push({ line: forLn, note: `Iteration ${i}: a new block scope is created with ${info.name} = ${i}.`, scopes: [{ name: "Global", vars: {}, children: children.map((c) => ({ ...c })) }] });
    }
    steps.push({ line: bodyLn, note: `Callbacks/loop body read each iteration's own \`${info.name}\`.`, scopes: [{ name: "Global", vars: { output: vals.join(", ") }, children: children.map((c, idx) => ({ ...c, badge: `reads ${vals[idx]}` })) }] });
  } else {
    for (const i of vals) steps.push({ line: forLn, note: `Iteration ${i}: the shared \`${info.name}\` is ${i}.`, scopes: [{ name: "Global", vars: { [info.name]: String(i) } }] });
    let end = info.init;
    while (limitOk(end) && end < 100) end++;
    steps.push({ line: forLn, note: `Loop condition fails when \`${info.name}\` becomes ${end}; that shared value remains.`, scopes: [{ name: "Global", vars: { [info.name]: String(end) } }] });
    steps.push({ line: bodyLn, note: `Later callbacks read the same shared \`${info.name}\`, so they see ${end}.`, scopes: [{ name: "Global", vars: { [info.name]: String(end), output: Array(vals.length).fill(String(end)).join(", ") } }] });
  }
  return steps;
}

function traceWhileLoop(code) {
  const lines = LINE(code);
  const startDecl = lines.map(parseDecl).find((d) => d && d.init != null);
  const whileInfo = lines.map(parseWhile).find(Boolean);
  if (!startDecl || !whileInfo) return null;
  const declLn = findLine(lines, new RegExp(`\\b(let|var|const)\\s+${escapeRegExp(startDecl.name)}\\b`));
  const whileLn = findLine(lines, /^\s*while\s*\(/);
  const bodyLogLn = findLine(lines, /console\.log\([^)]*\)/, whileLn);
  const incLn = findLine(lines, new RegExp(`\\b${escapeRegExp(whileInfo.name)}\\+\\+|${escapeRegExp(whileInfo.name)}\\s*=`), whileLn);
  let n = Number(startDecl.init);
  const steps = [{ line: declLn, note: `Line ${declLn}: \`${startDecl.name}\` is initialized to ${n}.`, scopes: [{ name: "Global", vars: { [startDecl.name]: String(n) } }] }];
  let guard = 0;
  const ok = (v) => (whileInfo.op === "<=" ? v <= whileInfo.limit : whileInfo.op === "<" ? v < whileInfo.limit : v <= whileInfo.limit);
  while (ok(n) && guard < 20) {
    steps.push({ line: whileLn, note: `Condition is true because ${n} ${whileInfo.op} ${whileInfo.limit}.`, scopes: [{ name: "Global", vars: { [startDecl.name]: String(n) } }] });
    steps.push({ line: bodyLogLn, note: `Loop body runs with \`${startDecl.name}\` = ${n}.`, scopes: [{ name: "Global", vars: { [startDecl.name]: String(n) } }] });
    n++;
    steps.push({ line: incLn, note: `\`${startDecl.name}\` is updated to ${n}.`, scopes: [{ name: "Global", vars: { [startDecl.name]: String(n) } }] });
    guard++;
  }
  steps.push({ line: whileLn, note: `Condition is false because ${n} ${whileInfo.op} ${whileInfo.limit} is no longer true.`, scopes: [{ name: "Global", vars: { [startDecl.name]: String(n) } }] });
  const doneLn = findLine(lines, /console\.log\((['"`])done\1\)/, whileLn);
  steps.push({ line: doneLn, note: `Loop finished. Final value is ${n}.`, scopes: [{ name: "Global", vars: { [startDecl.name]: String(n) } }] });
  return steps;
}

function traceLexicalScope(code) {
  const lines = LINE(code);
  const globalDecl = lines.map(parseDecl).find(Boolean);
  const fns = lines.map((l, i) => ({ ...parseFn(l), line: i + 1 })).filter((f) => f.name);
  if (fns.length < 1) return null;
  const outer = fns[0];
  const inner = fns[1];
  const outerDecl = lines.slice(outer.line, inner ? inner.line - 1 : lines.length).map(parseDecl).find(Boolean);
  const innerDecl = inner ? lines.slice(inner.line).map(parseDecl).find(Boolean) : null;
  const callOuter = findLine(lines, new RegExp(`^\\s*${escapeRegExp(outer.name)}\\s*\\(\\)`));
  const callInner = inner ? findLine(lines, new RegExp(`^\\s*${escapeRegExp(inner.name)}\\s*\\(\\)`), outer.line) : null;
  const logLine = findLine(lines, /console\.log\(/, inner ? inner.line : outer.line);
  const globalVars = {};
  if (globalDecl) globalVars[globalDecl.name] = globalDecl.init ? lit(globalDecl.init) : "undefined";
  globalVars[outer.name] = "ƒ";
  const steps = [];
  steps.push({ line: globalDecl ? findLine(lines, new RegExp(`\\b${escapeRegExp(globalDecl.name)}\\b`)) : 1, note: "Global declarations are created.", scopes: [{ name: "Global", vars: { ...globalVars } }] });
  if (inner) {
    const outerScope = { name: `${outer.name}()`, vars: { ...(outerDecl ? { [outerDecl.name]: lit(outerDecl.init || "undefined") } : {}), [inner.name]: "ƒ" } };
    steps.push({ line: callOuter, note: `Calling ${outer.name}() creates a new scope.`, scopes: [{ name: "Global", vars: { ...globalVars }, children: [outerScope] }] });
    const innerScope = { name: `${inner.name}()`, vars: innerDecl ? { [innerDecl.name]: lit(innerDecl.init || "undefined") } : {} };
    steps.push({ line: callInner, note: `Calling ${inner.name}() creates an inner scope inside ${outer.name}().`, scopes: [{ name: "Global", vars: { ...globalVars }, children: [{ ...outerScope, children: [innerScope] }] }] });
    steps.push({ line: logLine, note: "Inner scope can read its own vars, then outer vars, then globals (lexical scope).", scopes: [{ name: "Global", vars: { ...globalVars }, children: [{ ...outerScope, children: [innerScope] }] }] });
  } else {
    const outerScope = { name: `${outer.name}()`, vars: outerDecl ? { [outerDecl.name]: lit(outerDecl.init || "undefined") } : {} };
    steps.push({ line: callOuter, note: `Calling ${outer.name}() creates a new scope.`, scopes: [{ name: "Global", vars: { ...globalVars }, children: [outerScope] }] });
    steps.push({ line: logLine, note: "The function reads local values first, then outer/global values.", scopes: [{ name: "Global", vars: { ...globalVars }, children: [outerScope] }] });
  }
  steps.push({ line: callOuter, note: "After calls finish, function scopes are gone; global remains.", scopes: [{ name: "Global", vars: { ...globalVars } }] });
  return steps;
}

function traceClosure(code) {
  const lines = LINE(code);
  const factory = lines.map((l, i) => ({ ...parseFn(l), line: i + 1 })).find((f) => f.name);
  if (!factory) return null;
  const decl = lines.slice(factory.line).map(parseDecl).find(Boolean);
  if (!decl) return null;
  const callLine = findLine(lines, new RegExp(`=\\s*${escapeRegExp(factory.name)}\\s*\\(`));
  const callName = (lines[callLine - 1] || "").match(/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/)?.[1];
  const innerUpdate = findLine(lines, new RegExp(`\\b${escapeRegExp(decl.name)}\\s*(\\+\\+|=)`), factory.line);
  const retLine = findLine(lines, new RegExp(`return\\s+${escapeRegExp(decl.name)}`), factory.line);
  const firstUse = findLine(lines, new RegExp(`\\b${escapeRegExp(callName || "")}\\s*\\(`), callLine);
  let value = Number(lit(decl.init).replace(/"/g, ""));
  if (Number.isNaN(value)) value = 0;
  const global = { [factory.name]: "ƒ" };
  const steps = [
    { line: factory.line, note: `\`${factory.name}\` is stored in global memory.`, scopes: [{ name: "Global", vars: { ...global } }] },
    { line: callLine, note: `${factory.name}() runs and creates its local scope.`, scopes: [{ name: "Global", vars: { ...global }, children: [{ name: `${factory.name}()`, vars: { [decl.name]: String(value) } }] }] },
    { line: retLine || innerUpdate, note: `The returned function keeps a closure over \`${decl.name}\`.`, scopes: [{ name: "Global", vars: { ...global, ...(callName ? { [callName]: "ƒ (inner)" } : {}) }, children: [{ name: `Closure (${factory.name})`, vars: { [decl.name]: String(value) }, badge: "remembered" }] }] },
  ];
  if (callName) {
    value += 1;
    steps.push({ line: firstUse || innerUpdate, note: `${callName}() runs and updates the remembered \`${decl.name}\` to ${value}.`, scopes: [{ name: "Global", vars: { ...global, [callName]: "ƒ (inner)" } }, { name: "Closure (kept alive)", vars: { [decl.name]: String(value) }, badge: `remembered by ${callName}` }] });
    value += 1;
    steps.push({ line: findLine(lines, new RegExp(`\\b${escapeRegExp(callName)}\\s*\\(`), (firstUse || innerUpdate) + 0), note: `${callName}() runs again; the same closure value becomes ${value}.`, scopes: [{ name: "Global", vars: { ...global, [callName]: "ƒ (inner)" } }, { name: "Closure (kept alive)", vars: { [decl.name]: String(value) }, badge: `remembered by ${callName}` }] });
  }
  return steps;
}

export function traceCodeForTopic(topicId, code) {
  try {
    if (!code || !code.trim()) return { status: "empty" };
    switch (topicId) {
      case "tdz":
      case "hoisting": {
        const steps = traceHoistLike(code, topicId);
        return steps ? { status: "ok", steps } : { status: "unsupported" };
      }
      case "loop-let":
      case "loop-var": {
        const info = parseFor(LINE(code).find((l) => parseFor(l)) || "");
        if (!info) return { status: "unsupported" };
        if ((topicId === "loop-let" && info.kind !== "let") || (topicId === "loop-var" && info.kind !== "var")) {
          return { status: "unsupported", reason: `This lesson traces \`for\` loops declared with \`${topicId === "loop-let" ? "let" : "var"}\`.` };
        }
        const steps = traceForLoop(code);
        return steps ? { status: "ok", steps } : { status: "unsupported" };
      }
      case "loop-while": {
        const steps = traceWhileLoop(code);
        return steps ? { status: "ok", steps } : { status: "unsupported" };
      }
      case "lexical-scope": {
        const steps = traceLexicalScope(code);
        return steps ? { status: "ok", steps } : { status: "unsupported" };
      }
      case "closure": {
        const steps = traceClosure(code);
        return steps ? { status: "ok", steps } : { status: "unsupported" };
      }
      default:
        return { status: "unsupported" };
    }
  } catch {
    return { status: "unsupported" };
  }
}
