const MAX_RUNTIME_MS = 8000;
const IDLE_MS = 150;

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const locationFromStack = (stack) => {
  const match = /<anonymous>:(\d+):(\d+)/.exec(stack || "") || /:(\d+):(\d+)\)/.exec(stack || "");
  return match ? { line: Number(match[1]), column: Number(match[2]) } : {};
};

const format = (args) =>
  args
    .map((arg) => {
      if (typeof arg === "string") return arg;
      if (arg === undefined) return "undefined";
      if (typeof arg === "function") return `[Function${arg.name ? `: ${arg.name}` : ""}]`;
      if (typeof arg === "symbol") return arg.toString();
      if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
      try {
        const json = JSON.stringify(arg);
        return json === undefined ? String(arg) : json;
      } catch {
        return String(arg);
      }
    })
    .join(" ");

const hintFor = (error, files, activeName) => {
  if (error.name === "ReferenceError") {
    const name = /([A-Za-z_$][\w$]*) is not defined/.exec(error.message)?.[1];
    if (name) {
      const pattern = new RegExp(`\\b(?:const|let|var|function|class)\\s+${escapeRegExp(name)}\\b`);
      const other = files.find((file) => file.name !== activeName && pattern.test(file.code));
      if (other) {
        const specifier = other.name.replace(/\.js$/, "");
        return `"${name}" is declared in ${other.name}. Import it here with import { ${name} } from './${specifier}.js', or run ${other.name} instead.`;
      }
      return `"${name}" is not declared in ${activeName}. Declare it with let/const/var/function, or import it before use.`;
    }
  }
  if (error.name === "SyntaxError") {
    return "Check the line above for a missing bracket, quote or comma before the reported position.";
  }
  if (error.name === "TypeError") {
    return "The value at this line is not the type the operation expects. Log it first to see what it holds.";
  }
  return "";
};

self.onmessage = (event) => {
  const { code, files = [], activeName = "main.js" } = event.data;
  const send = (level, text, extra = {}) =>
    self.postMessage({ level, text, time: new Date().toLocaleTimeString([], { hour12: false }), ...extra });

  const nativeSetTimeout = self.setTimeout.bind(self);
  const nativeClearTimeout = self.clearTimeout.bind(self);
  const nativeSetInterval = self.setInterval.bind(self);
  const nativeClearInterval = self.clearInterval.bind(self);

  console.log = (...args) => send("log", format(args));
  console.info = (...args) => send("info", format(args));
  console.debug = (...args) => send("debug", format(args));
  console.warn = (...args) => send("warn", format(args));
  console.error = (...args) => send("error", format(args));
  console.table = (...args) => send("log", format(args));

  const reportError = (error, hint = "") =>
    send("error", `${error?.name ?? "Error"}: ${error?.message ?? String(error)}`, {
      ...locationFromStack(error?.stack),
      hint,
    });

  self.addEventListener("error", (errorEvent) => {
    reportError(
      errorEvent.error ?? new Error(errorEvent.message),
      "This happened inside a timer or callback, after the main script finished.",
    );
  });

  self.addEventListener("unhandledrejection", (rejectionEvent) => {
    const reason = rejectionEvent.reason;
    const text = reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason);
    send("error", `Unhandled promise rejection: ${text}`, {
      hint: "Add .catch(...) to the promise, or use try/catch around await.",
    });
  });

  const timeouts = new Set();
  const intervals = new Set();
  const startedAt = performance.now();
  let finished = false;
  let idleTimer = null;
  let maxTimer = null;

  const sendPending = () =>
    self.postMessage({ internal: "pending", pending: timeouts.size + intervals.size });

  const finish = (message) => {
    if (finished) return;
    finished = true;
    nativeClearTimeout(idleTimer);
    nativeClearTimeout(maxTimer);
    timeouts.forEach((id) => nativeClearTimeout(id));
    intervals.forEach((id) => nativeClearInterval(id));
    timeouts.clear();
    intervals.clear();
    sendPending();
    send("system", message ?? `Completed in ${Math.round(performance.now() - startedAt)} ms`, { done: true });
  };

  const scheduleFinish = () => {
    if (finished || timeouts.size > 0 || intervals.size > 0) return;
    nativeClearTimeout(idleTimer);
    idleTimer = nativeSetTimeout(() => finish(), IDLE_MS);
  };

  self.setTimeout = (fn, delay = 3000, ...args) => {
    if (finished) return 0;
    const id = nativeSetTimeout(() => {
      timeouts.delete(id);
      sendPending();
      try {
        fn(...args);
      } catch (error) {
        reportError(error, "This happened inside a setTimeout callback.");
      } finally {
        scheduleFinish();
      }
    }, delay);
    timeouts.add(id);
    sendPending();
    return id;
  };

  self.clearTimeout = (id) => {
    timeouts.delete(id);
    nativeClearTimeout(id);
    sendPending();
    scheduleFinish();
  };

  self.setInterval = (fn, delay = 3000, ...args) => {
    if (finished) return 0;
    const id = nativeSetInterval(() => {
      try {
        fn(...args);
      } catch (error) {
        reportError(error, "This happened inside a setInterval callback.");
      }
    }, delay);
    intervals.add(id);
    sendPending();
    return id;
  };

  self.clearInterval = (id) => {
    intervals.delete(id);
    nativeClearInterval(id);
    sendPending();
    scheduleFinish();
  };

  maxTimer = nativeSetTimeout(
    () => finish(`Sandbox stopped after ${MAX_RUNTIME_MS / 1000}s (a timer is still running).`),
    MAX_RUNTIME_MS,
  );

  try {
    (0, eval)(code);
  } catch (error) {
    reportError(error, hintFor(error, files, activeName));
  } finally {
    scheduleFinish();
  }
};
