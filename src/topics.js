export const topics = [
  {
    id: "tdz",
    title: "TDZ (let/const)",
    diagram: "scope",
    code: `console.log(a);
var a = 1;
console.log(a);

console.log(b);
let b = 2;`,
    steps: [
      {
        line: 1,
        note: "Creation phase (before running): `var a` is hoisted and set to undefined. `let b` is hoisted too, but it stays in the TDZ (Temporal Dead Zone) until its declaration line.",
        scopes: [{ name: "Global", vars: { a: "undefined", b: "TDZ" } }],
      },
      {
        line: 1,
        note: "Line 1 runs: console.log(a) reads `a`. It exists, so it prints undefined (not an error).",
        scopes: [{ name: "Global", vars: { a: "undefined", b: "TDZ" } }],
      },
      {
        line: 2,
        note: "Line 2 runs: `a` is assigned the value 1.",
        scopes: [{ name: "Global", vars: { a: "1", b: "TDZ" } }],
      },
      {
        line: 3,
        note: "Line 3 runs: console.log(a) reads `a` and prints 1.",
        scopes: [{ name: "Global", vars: { a: "1", b: "TDZ" } }],
      },
      {
        line: 5,
        note: "Line 5 runs: console.log(b) tries to read `b`, but `b` is still in the TDZ. JavaScript throws a ReferenceError — you cannot use a let variable before its declaration.",
        scopes: [{ name: "Global", vars: { a: "1", b: "TDZ" } }],
      },
      {
        line: 6,
        note: "If the error didn't stop execution, line 6 would initialize `b` to 2 and the TDZ would end. This is the moment `let` becomes usable.",
        scopes: [{ name: "Global", vars: { a: "1", b: "2" } }],
      },
    ],
  },
  {
    id: "hoisting",
    title: "Hoisting (var vs let vs function)",
    diagram: "scope",
    code: `console.log(greet);
console.log(num);
console.log(name);

function greet() {
  return "hello";
}
var num = 5;
let name = "Ali";`,
    steps: [
      {
        line: 1,
        note: "Creation phase: function declarations are hoisted fully. `var num` is hoisted as undefined. `let name` is hoisted but left in the TDZ.",
        scopes: [
          { name: "Global", vars: { greet: "ƒ", num: "undefined", name: "TDZ" } },
        ],
      },
      {
        line: 1,
        note: "Line 1: console.log(greet) prints the function itself — function declarations are ready before any code runs.",
        scopes: [
          { name: "Global", vars: { greet: "ƒ", num: "undefined", name: "TDZ" } },
        ],
      },
      {
        line: 2,
        note: "Line 2: console.log(num) prints undefined. The variable exists (var hoisting), but its assignment hasn't happened yet.",
        scopes: [
          { name: "Global", vars: { greet: "ƒ", num: "undefined", name: "TDZ" } },
        ],
      },
      {
        line: 3,
        note: "Line 3: console.log(name) throws a ReferenceError because `name` is a let variable still in the TDZ.",
        scopes: [
          { name: "Global", vars: { greet: "ƒ", num: "undefined", name: "TDZ" } },
        ],
      },
      {
        line: 8,
        note: "Line 8 (if reached): `num` gets assigned 5. The var was already there; this just sets its value.",
        scopes: [
          { name: "Global", vars: { greet: "ƒ", num: "5", name: "TDZ" } },
        ],
      },
      {
        line: 9,
        note: "Line 9 (if reached): `name` is initialized to \"Ali\". The TDZ ends here for `name`.",
        scopes: [
          { name: "Global", vars: { greet: "ƒ", num: "5", name: "\"Ali\"" } },
        ],
      },
    ],
  },
  {
    id: "lexical-scope",
    title: "Lexical scope",
    diagram: "scope",
    code: `let lang = "JS";

function outer() {
  let level = "outer";
  function inner() {
    let level2 = "inner";
    console.log(lang, level, level2);
  }
  inner();
}

outer();`,
    steps: [
      {
        line: 1,
        note: "Line 1 runs: `lang` is created in the Global scope with value \"JS\".",
        scopes: [{ name: "Global", vars: { lang: "\"JS\"" } }],
      },
      {
        line: 3,
        note: "Lines 3-10 define `outer` (and `inner` inside it). Functions are stored, not run yet.",
        scopes: [{ name: "Global", vars: { lang: "\"JS\"", outer: "ƒ" } }],
      },
      {
        line: 12,
        note: "Line 12 calls outer(). A new scope is created for this call. `level` is set to \"outer\" and `inner` is stored in outer's scope.",
        scopes: [
          {
            name: "Global",
            vars: { lang: "\"JS\"", outer: "ƒ" },
            children: [{ name: "outer()", vars: { level: "\"outer\"", inner: "ƒ" } }],
          },
        ],
      },
      {
        line: 9,
        note: "Line 9 calls inner() from inside outer(). A new scope is created inside outer's scope.",
        scopes: [
          {
            name: "Global",
            vars: { lang: "\"JS\"", outer: "ƒ" },
            children: [
              {
                name: "outer()",
                vars: { level: "\"outer\"", inner: "ƒ" },
                children: [{ name: "inner()", vars: { level2: "\"inner\"" } }],
              },
            ],
          },
        ],
      },
      {
        line: 7,
        note: "Line 7: inner() looks up `lang`, `level`, `level2`. It finds level2 locally, level in outer(), and lang in Global. This lookup-by-where-it-was-written is lexical scope.",
        scopes: [
          {
            name: "Global",
            vars: { lang: "\"JS\"", outer: "ƒ" },
            children: [
              {
                name: "outer()",
                vars: { level: "\"outer\"", inner: "ƒ" },
                children: [{ name: "inner()", vars: { level2: "\"inner\"" } }],
              },
            ],
          },
        ],
      },
      {
        line: 12,
        note: "After inner() and outer() finish, their call scopes are gone. Only Global remains.",
        scopes: [{ name: "Global", vars: { lang: "\"JS\"", outer: "ƒ" } }],
      },
    ],
  },
  {
    id: "closure",
    title: "Closures",
    diagram: "scope",
    code: `function makeCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}
const c = makeCounter();
console.log(c());
console.log(c());`,
    steps: [
      {
        line: 1,
        note: "Function makeCounter is stored in global memory.",
        scopes: [{ name: "Global", vars: { makeCounter: "ƒ" } }],
      },
      {
        line: 8,
        note: "makeCounter() runs: a new scope is created with count = 0.",
        scopes: [
          {
            name: "Global",
            vars: { makeCounter: "ƒ" },
            children: [{ name: "makeCounter()", vars: { count: "0" } }],
          },
        ],
      },
      {
        line: 3,
        note: "makeCounter returns the inner function. That inner function was created inside makeCounter, so it keeps a hidden link to count.",
        scopes: [
          {
            name: "Global",
            vars: { makeCounter: "ƒ" },
            children: [{ name: "makeCounter()", vars: { count: "0" } }],
          },
        ],
      },
      {
        line: 9,
        note: "makeCounter finishes, but the inner function still remembers count. That is a closure. `c` now holds the inner function.",
        scopes: [
          { name: "Global", vars: { makeCounter: "ƒ", c: "ƒ (inner)" } },
          { name: "Closure (kept alive)", vars: { count: "0" }, badge: "🔗 remembered by c" },
        ],
      },
      {
        line: 9,
        note: "c() runs (first call): it reads count from its closure, increments it to 1, and returns 1.",
        scopes: [
          { name: "Global", vars: { makeCounter: "ƒ", c: "ƒ (inner)" } },
          { name: "Closure (kept alive)", vars: { count: "1" }, badge: "🔗 remembered by c" },
        ],
      },
      {
        line: 10,
        note: "c() runs again: the same closure count becomes 2. The variable survived because `c` still references it.",
        scopes: [
          { name: "Global", vars: { makeCounter: "ƒ", c: "ƒ (inner)" } },
          { name: "Closure (kept alive)", vars: { count: "2" }, badge: "🔗 remembered by c" },
        ],
      },
    ],
  },
  {
    id: "loop-let",
    title: "Loop: for with let",
    diagram: "scope",
    code: `for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 3000);
}
// prints: 0, 1, 2`,
    steps: [
      {
        line: 1,
        note: "With `let`, each loop iteration gets its own `i`. Think: a fresh box per iteration.",
        scopes: [{ name: "Global", vars: {} }],
      },
      {
        line: 1,
        note: "Iteration 0: a new block scope is created with i = 0. The callback scheduled here will remember this i.",
        scopes: [
          {
            name: "Global",
            vars: {},
            children: [{ name: "Iteration 0", vars: { i: "0" }, badge: "own i" }],
          },
        ],
      },
      {
        line: 1,
        note: "Iteration 1: a different block scope is created with i = 1. It's a separate `i`, not the same variable.",
        scopes: [
          {
            name: "Global",
            vars: {},
            children: [
              { name: "Iteration 0", vars: { i: "0" }, badge: "own i" },
              { name: "Iteration 1", vars: { i: "1" }, badge: "own i" },
            ],
          },
        ],
      },
      {
        line: 1,
        note: "Iteration 2: a third block scope is created with i = 2. Three iterations = three separate i boxes.",
        scopes: [
          {
            name: "Global",
            vars: {},
            children: [
              { name: "Iteration 0", vars: { i: "0" }, badge: "own i" },
              { name: "Iteration 1", vars: { i: "1" }, badge: "own i" },
              { name: "Iteration 2", vars: { i: "2" }, badge: "own i" },
            ],
          },
        ],
      },
      {
        line: 1,
        note: "The loop checks i < 3 again. i would become 3, so the condition fails and the loop stops (no Iteration 3 box).",
        scopes: [
          {
            name: "Global",
            vars: {},
            children: [
              { name: "Iteration 0", vars: { i: "0" }, badge: "own i" },
              { name: "Iteration 1", vars: { i: "1" }, badge: "own i" },
              { name: "Iteration 2", vars: { i: "2" }, badge: "own i" },
            ],
          },
        ],
      },
      {
        line: 2,
        note: "Callbacks run later. Each one reads its own remembered i. Output: 0, 1, 2.",
        scopes: [
          {
            name: "Global",
            vars: { output: "0, 1, 2" },
            children: [
              { name: "Iteration 0", vars: { i: "0" }, badge: "callback reads 0" },
              { name: "Iteration 1", vars: { i: "1" }, badge: "callback reads 1" },
              { name: "Iteration 2", vars: { i: "2" }, badge: "callback reads 2" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "loop-var",
    title: "Loop: for with var",
    diagram: "scope",
    code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 3000);
}
// prints: 3, 3, 3`,
    steps: [
      {
        line: 1,
        note: "With `var`, there is only ONE `i`. It belongs to the surrounding scope (Global), not to each iteration.",
        scopes: [{ name: "Global", vars: { i: "undefined" } }],
      },
      {
        line: 1,
        note: "Iteration 0: i is 0. The callback is scheduled, but it does not get its own copy of i — it will read the same shared i later.",
        scopes: [{ name: "Global", vars: { i: "0" } }],
      },
      {
        line: 1,
        note: "Iteration 1: the same shared i becomes 1.",
        scopes: [{ name: "Global", vars: { i: "1" } }],
      },
      {
        line: 1,
        note: "Iteration 2: the same shared i becomes 2.",
        scopes: [{ name: "Global", vars: { i: "2" } }],
      },
      {
        line: 1,
        note: "Loop ends: i++ runs one more time, making i = 3. Now the condition (3 < 3) is false.",
        scopes: [{ name: "Global", vars: { i: "3" } }],
      },
      {
        line: 2,
        note: "Callbacks run later. All three read the same shared i, which is now 3. Output: 3, 3, 3.",
        scopes: [{ name: "Global", vars: { i: "3", output: "3, 3, 3" } }],
      },
    ],
  },
  {
    id: "loop-while",
    title: "Loop: while counter",
    diagram: "scope",
    code: `let n = 1;
while (n <= 3) {
  console.log(n);
  n++;
}
console.log("done");`,
    steps: [
      {
        line: 1,
        note: "Line 1: `n` is created and set to 1.",
        scopes: [{ name: "Global", vars: { n: "1" } }],
      },
      {
        line: 2,
        note: "Line 2: check the condition (n <= 3). 1 <= 3 is true, so we enter the loop.",
        scopes: [{ name: "Global", vars: { n: "1" } }],
      },
      {
        line: 3,
        note: "Line 3: console.log(n) prints 1.",
        scopes: [{ name: "Global", vars: { n: "1" } }],
      },
      {
        line: 4,
        note: "Line 4: n++ updates the same variable. n becomes 2.",
        scopes: [{ name: "Global", vars: { n: "2" } }],
      },
      {
        line: 2,
        note: "Back to line 2: check (n <= 3). 2 <= 3 is true, so the loop runs again.",
        scopes: [{ name: "Global", vars: { n: "2" } }],
      },
      {
        line: 3,
        note: "Line 3: console.log(n) prints 2.",
        scopes: [{ name: "Global", vars: { n: "2" } }],
      },
      {
        line: 4,
        note: "Line 4: n++ updates n to 3.",
        scopes: [{ name: "Global", vars: { n: "3" } }],
      },
      {
        line: 2,
        note: "Back to line 2: check (n <= 3). 3 <= 3 is true (equal counts), so the loop runs once more.",
        scopes: [{ name: "Global", vars: { n: "3" } }],
      },
      {
        line: 3,
        note: "Line 3: console.log(n) prints 3.",
        scopes: [{ name: "Global", vars: { n: "3" } }],
      },
      {
        line: 4,
        note: "Line 4: n++ updates n to 4.",
        scopes: [{ name: "Global", vars: { n: "4" } }],
      },
      {
        line: 2,
        note: "Back to line 2: check (n <= 3). 4 <= 3 is false, so the loop stops.",
        scopes: [{ name: "Global", vars: { n: "4" } }],
      },
      {
        line: 6,
        note: "Line 6: console.log(\"done\") runs after the loop. Final value of n is 4.",
        scopes: [{ name: "Global", vars: { n: "4" } }],
      },
    ],
  },
  {
    id: "event-loop",
    title: "Event Loop (sync → micro → macro)",
    diagram: "eventloop",
    code: `console.log("A");
setTimeout(() => console.log("B"), 3000);
Promise.resolve().then(() => console.log("C"));
console.log("D");`,
    steps: [
      {
        line: 1,
        note: "Script starts. console.log(\"A\") goes on the call stack (sync code runs first).",
        stack: [{ id: "log-a", label: 'console.log("A")', tone: "sync" }],
        webApis: [],
        micro: [],
        macro: [],
        output: [],
      },
      {
        line: 1,
        note: "A prints. The sync call finishes and leaves the stack.",
        stack: [],
        webApis: [],
        micro: [],
        macro: [],
        output: ["A"],
      },
      {
        line: 2,
        note: "setTimeout(...) runs on the stack and hands its 3s timer to Web APIs.",
        stack: [{ id: "set-timeout", label: "setTimeout(cb, 3000)", tone: "sync" }],
        webApis: [],
        micro: [],
        macro: [],
        output: ["A"],
      },
      {
        line: 2,
        note: "Timer waits in Web APIs. JavaScript does not pause; it moves on.",
        stack: [],
        webApis: [{ id: "timer-b", label: "timer 3000ms → B", tone: "timer" }],
        micro: [],
        macro: [],
        output: ["A"],
      },
      {
        line: 2,
        note: "After about 3s, the timer finishes. Its callback moves to the Task Queue (macrotask).",
        stack: [],
        webApis: [],
        micro: [],
        macro: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        output: ["A"],
      },
      {
        line: 3,
        note: "Promise resolves. .then(...) schedules its callback in the Microtask Queue.",
        stack: [],
        webApis: [],
        micro: [{ id: "then-c", label: '() => log("C")', tone: "micro" }],
        macro: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        output: ["A"],
      },
      {
        line: 4,
        note: "console.log(\"D\") is sync, so it runs now on the call stack.",
        stack: [{ id: "log-d", label: 'console.log("D")', tone: "sync" }],
        webApis: [],
        micro: [{ id: "then-c", label: '() => log("C")', tone: "micro" }],
        macro: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        output: ["A"],
      },
      {
        line: 4,
        note: "D prints. The stack is empty, so the event loop can check queues.",
        stack: [],
        webApis: [],
        micro: [{ id: "then-c", label: '() => log("C")', tone: "micro" }],
        macro: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        output: ["A", "D"],
      },
      {
        line: 3,
        note: "Event loop picks microtasks first. The promise callback moves to the stack.",
        stack: [{ id: "then-c", label: '() => log("C")', tone: "micro" }],
        webApis: [],
        micro: [],
        macro: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        output: ["A", "D"],
        loopPick: "micro",
      },
      {
        line: 3,
        note: "C prints. Microtasks are empty now.",
        stack: [],
        webApis: [],
        micro: [],
        macro: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        output: ["A", "D", "C"],
      },
      {
        line: 2,
        note: "Next, the event loop takes one task from the Task Queue.",
        stack: [{ id: "timer-b", label: '() => log("B")', tone: "macro" }],
        webApis: [],
        micro: [],
        macro: [],
        output: ["A", "D", "C"],
        loopPick: "macro",
      },
      {
        line: 2,
        note: "B prints last. Order: sync (A, D), then microtask (C), then timeout (B).",
        stack: [],
        webApis: [],
        micro: [],
        macro: [],
        output: ["A", "D", "C", "B"],
      },
    ],
  },
  {
    id: "stack-primitives",
    title: "Stack vs Heap: Primitives",
    group: "Memory",
    diagram: "stackheap",
    code: `let a = 10;
let b = a;
b = 20;`,
    steps: [
      {
        line: 1,
        note: "10 is a simple value, so it lives directly in the Stack. No heap object is created.",
        stack: [{ frame: "Global", vars: [{ name: "a", value: "10" }] }],
        heap: [],
      },
      {
        line: 2,
        note: "b = a copies the value. Now a and b are two separate Stack boxes.",
        stack: [{ frame: "Global", vars: [{ name: "a", value: "10" }, { name: "b", value: "10" }] }],
        heap: [],
      },
      {
        line: 3,
        note: "Changing b only changes b. a stays 10 because primitives are copied by value.",
        stack: [{ frame: "Global", vars: [{ name: "a", value: "10" }, { name: "b", value: "20" }] }],
        heap: [],
      },
    ],
  },
  {
    id: "stack-objects",
    title: "Stack vs Heap: Objects",
    group: "Memory",
    diagram: "stackheap",
    code: `const p = { name: "A" };
const q = p;
q.name = "B";
console.log(p.name);`,
    steps: [
      {
        line: 1,
        note: "The object { name: 'A' } is created in the HEAP. p holds only its address.",
        stack: [{ frame: "Global", vars: [{ name: "p", ref: "h1" }] }],
        heap: [{ id: "h1", label: "{ name: 'A' }" }],
      },
      {
        line: 2,
        note: "q = p copies the ADDRESS, not the object. Both point to the same object.",
        stack: [
          {
            frame: "Global",
            vars: [{ name: "p", ref: "h1" }, { name: "q", ref: "h1" }],
          },
        ],
        heap: [{ id: "h1", label: "{ name: 'A' }" }],
      },
      {
        line: 3,
        note: "Changing the object through q also changes it for p, because there is only one object.",
        stack: [
          {
            frame: "Global",
            vars: [{ name: "p", ref: "h1" }, { name: "q", ref: "h1" }],
          },
        ],
        heap: [{ id: "h1", label: "{ name: 'B' }", changed: true }],
      },
      {
        line: 4,
        note: "Prints B. Same object, two names.",
        stack: [
          {
            frame: "Global",
            vars: [{ name: "p", ref: "h1" }, { name: "q", ref: "h1" }],
          },
        ],
        heap: [{ id: "h1", label: "{ name: 'B' }" }],
      },
    ],
  },
  {
    id: "call-stack",
    title: "Call Stack (push and pop)",
    group: "Memory",
    diagram: "stackheap",
    code: `function c() { return 1; }
function b() { return c(); }
function a() { return b(); }
a();`,
    steps: [
      {
        line: 1,
        note: "The stack starts with Global. Function declarations are ready to be called.",
        stack: [{ frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 4,
        note: "a() is called, so its frame is pushed on top of the stack.",
        stack: [{ frame: "a()", vars: [] }, { frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 3,
        note: "a calls b(). The b() frame is pushed above a().",
        stack: [{ frame: "b()", vars: [] }, { frame: "a()", vars: [] }, { frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 2,
        note: "b calls c(). Now c() is the currently running frame.",
        stack: [
          { frame: "c()", vars: [] },
          { frame: "b()", vars: [] },
          { frame: "a()", vars: [] },
          { frame: "Global", vars: [] },
        ],
        heap: [],
      },
      {
        line: 1,
        note: "c returns 1. Its frame is cleaned up automatically and pops off.",
        stack: [
          { frame: "b()", vars: [{ name: "return", value: "1" }] },
          { frame: "a()", vars: [] },
          { frame: "Global", vars: [] },
        ],
        heap: [],
      },
      {
        line: 2,
        note: "b returns c's value and pops off.",
        stack: [{ frame: "a()", vars: [{ name: "return", value: "1" }] }, { frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 3,
        note: "a returns b's value and pops off. Only Global is left.",
        stack: [{ frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 4,
        note: "The call is finished. The stack cleans itself.",
        stack: [{ frame: "Global", vars: [] }],
        heap: [],
      },
    ],
  },
  {
    id: "stack-overflow",
    title: "Stack Overflow",
    group: "Memory",
    diagram: "stackheap",
    code: `function f() { f(); }
f();`,
    steps: [
      {
        line: 1,
        note: "The stack starts with Global. f() is declared and ready.",
        stack: [{ frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 2,
        note: "f() is called. One frame is pushed.",
        stack: [{ frame: "f() #1", vars: [] }, { frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 1,
        note: "f calls itself. Another frame is pushed; the first one has not returned yet.",
        stack: [{ frame: "f() #2", vars: [] }, { frame: "f() #1", vars: [] }, { frame: "Global", vars: [] }],
        heap: [],
      },
      {
        line: 1,
        note: "Each call adds a new frame. No frame pops because nothing returns.",
        stack: [
          { frame: "f() #3", vars: [] },
          { frame: "f() #2", vars: [] },
          { frame: "f() #1", vars: [] },
          { frame: "Global", vars: [] },
        ],
        heap: [],
      },
      {
        line: 1,
        note: "The pile keeps growing: f() #4, then f() #5, then f() #6.",
        stack: [
          { frame: "f() #6", vars: [] },
          { frame: "f() #5", vars: [] },
          { frame: "f() #4", vars: [] },
          { frame: "f() #3", vars: [] },
          { frame: "f() #2", vars: [] },
          { frame: "f() #1", vars: [] },
          { frame: "Global", vars: [] },
        ],
        heap: [],
      },
      {
        line: 1,
        note: "There are too many frames. JavaScript stops before the browser runs out of memory.",
        stack: [
          { frame: "...", vars: [], ellipsis: true },
          { frame: "f() #6", vars: [] },
          { frame: "f() #5", vars: [] },
          { frame: "f() #4", vars: [] },
          { frame: "f() #3", vars: [] },
          { frame: "f() #2", vars: [] },
          { frame: "f() #1", vars: [] },
          { frame: "Global", vars: [] },
        ],
        heap: [],
        overflow: true,
      },
    ],
  },
  {
    id: "gc-intro",
    title: "Garbage Collection (intro)",
    group: "Memory",
    diagram: "stackheap",
    code: `let p = { name: "A" };
p = null;`,
    steps: [
      {
        line: 1,
        note: "The object lives in the heap. p holds only its address.",
        stack: [{ frame: "Global", vars: [{ name: "p", ref: "h1" }] }],
        heap: [{ id: "h1", label: "{ name: 'A' }" }],
      },
      {
        line: 2,
        note: "p = null removes the stack chip. Nobody points to h1, so it becomes garbage.",
        stack: [{ frame: "Global", vars: [{ name: "p", value: "null" }] }],
        heap: [{ id: "h1", label: "nobody points here", unreachable: true }],
      },
      {
        line: 2,
        note: "The collector sweeps the unreachable object. The stack cleans itself; the heap needs a garbage collector.",
        stack: [{ frame: "Global", vars: [{ name: "p", value: "null" }] }],
        heap: [{ id: "h1", label: "collected", collected: true }],
      },
    ],
  },
];
