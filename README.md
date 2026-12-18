# CodeLens — JavaScript Visualizer

CodeLens is a static React app for learning how JavaScript works by **seeing code run**. Pick a lesson, step through it line by line, watch variables/scopes/memory change in a diagram, and run your own code in a sandboxed browser worker.

It is designed for beginners and intermediate learners who want answers to questions like:

- Why does `var` print `undefined` but `let` throws before its declaration?
- Why do `for (let i...)` callbacks print `0, 1, 2` while `for (var i...)` prints `3, 3, 3`?
- Why does a promise callback run before a `setTimeout` callback?
- What actually lives on the Stack and what lives on the Heap?
- How does garbage collection know an object is no longer needed?

---

## Quick start

```bash
npm install
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173/`.

Production build:

```bash
npm run build
npm run preview
```

Lint:

```bash
npm run lint
```

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite development server with hot reload. |
| `npm run build` | Creates the production build in `dist/`. |
| `npm run preview` | Serves the production build locally. |
| `npm run lint` | Runs ESLint across the project. |

---

## What the app does

### Editor and lessons

- Choose a lesson from the **Lesson** dropdown.
- Each lesson gets its own editor page/tab, for example `tdz.js` or `event-loop.js`.
- Your edits are remembered when you switch lessons and switch back.
- **Load example** restores the prewritten code for the active lesson.
- **New page** creates an extra scratch file for experiments.

### Step-by-step visualization

- **Prev / Play / Pause / Next / Reset** controls move through the lesson steps.
- The active code line is highlighted in Monaco.
- The **What’s happening** panel explains the current step.
- The diagram updates with animated state: scopes, event-loop queues, stack frames, heap objects, etc.

### Run and console

- **Run** or `Ctrl/Cmd + Enter` executes the active editor file in a Web Worker.
- `console.log`, `console.info`, `console.debug`, `console.warn`, `console.error`, and `console.table` are captured in the Console panel.
- Errors include line/column details and beginner-friendly hints when possible.
- Timers are tracked: if code is waiting on `setTimeout`/`setInterval`, the console shows a blinking **Waiting for timer** caret.
- The sandbox stops after 8 seconds so runaway code cannot hang the browser.

### Custom code behavior

The step diagram is lesson-driven, not a full JavaScript engine trace.

- The first seven scope/loop lessons have a small heuristic tracer in `src/utils/traceCode.js`. It recognizes the lesson’s intended pattern.
- If your custom code is outside that pattern, you get an inline **Playground note** saying the step view cannot trace it. **Run/Console still works.**
- Event Loop and Memory lessons use fixed prewritten steps. Custom code in those lessons can still be run in the console, but the diagram always shows the lesson’s example.

---

## Tech stack

| Technology | Purpose |
|---|---|
| React 19 | UI and state-driven rendering. |
| Vite 8 | Dev server, production build, and Web Worker bundling. |
| Tailwind CSS 4 | Utility styling through `@tailwindcss/vite`. |
| Monaco Editor | JavaScript editor with syntax highlighting and line decorations. |
| Framer Motion | Animated scope boxes, queue items, stack frames, and heap objects. |
| React Router 7 | App routing (`/` renders the visualizer). |
| Web Worker | Runs user JavaScript off the main thread. |

---

## Project structure

```text
src/
  main.jsx                    React entry point.
  App.jsx                     RouterProvider wrapper.
  router.jsx                  Route definitions.
  index.css                   Tailwind import, global light theme, keyframes.
  topics.js                   All lesson data: ids, titles, example code, steps.

  pages/
    VisualizerPage.jsx        Provides VisualizerProvider and renders the layout.

  context/
    VisualizerContext.jsx     Shares visualizer state with components.

  hooks/
    useVisualizer.js          Core state: topics, files, steps, running, console.
    useVisualizerContext.js   Access hook for the React context.

  components/
    VisualizerLayout.jsx      Main screen layout and panel composition.
    TopicSelect.jsx           Lesson dropdown, grouped Memory lessons.
    EditorTabs.jsx            Per-lesson tabs plus extra scratch pages.
    Editor.jsx                Monaco editor, line highlight, Ctrl/Cmd+Enter run.
    Stepper.jsx               Prev/Play/Pause/Next/Reset controls.
    ConsolePanel.jsx          Console output, filters, pending timer caret.
    Icons.jsx                 Small inline SVG icons.

  diagrams/
    ScopeDiagram.jsx          Nested scope boxes for scope/loop lessons.
    EventLoopDiagram.jsx      Call stack, Web APIs, microtask/task queues.
    StackHeapDiagram.jsx      Stack frames, heap objects, GC states.
    MemoryDiagram.jsx         Reserved placeholder; no lesson currently uses it.

  utils/
    traceCode.js              Heuristic tracer for supported custom-code lessons.

  runner.worker.js            Sandbox that executes code and posts console output.
```

---

## How state flows

1. `VisualizerPage.jsx` wraps the app in `VisualizerProvider`.
2. `VisualizerContext.jsx` calls `useVisualizer.js` and shares its returned value.
3. `useVisualizer.js` derives the active lesson, active file, diagram steps, console entries, and notices.
4. Components read what they need through `useVisualizerContext()`.
5. `runner.worker.js` is created only when **Run** is pressed.

Important state in `useVisualizer.js`:

- `topicId` — selected lesson.
- `files` — one tab per visited lesson plus optional scratch pages.
- `activeFileId` — currently visible editor tab.
- `rawStepIndex` / derived `stepIndex` — current diagram step.
- `entries` — console messages.
- `isRunning` / `pendingCount` — runner and timer status.

---

# Lessons

Every lesson’s source of truth is `src/topics.js`. Each topic object has:

- `id` — stable lesson key, also used as the tab filename: `<id>.js`.
- `title` — dropdown label and diagram heading.
- `diagram` — which diagram component renders it.
- `code` — prewritten example loaded into the editor.
- `steps` — prewritten visual states used by the diagram.

The **Run** behavior for every lesson comes from `src/runner.worker.js`.

---

## 1. TDZ (let/const)

**ID:** `tdz`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "tdz"`)

```js
console.log(a);
var a = 1;
console.log(a);

console.log(b);
let b = 2;
```

### What it teaches

- `var a` is hoisted and initialized to `undefined`, so `console.log(a)` works before the declaration line.
- `let b` is also hoisted, but stays in the **Temporal Dead Zone** until `let b = 2` runs.
- Reading `b` too early throws a `ReferenceError`.
- The diagram shows `a: "undefined"` and `b: "TDZ"` before execution starts.

---

## 2. Hoisting (var vs let vs function)

**ID:** `hoisting`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "hoisting"`)

```js
console.log(greet);
console.log(num);
console.log(name);

function greet() {
  return "hello";
}
var num = 5;
let name = "Ali";
```

### What it teaches

- Function declarations are fully hoisted, so `greet` is callable before its source line.
- `var num` exists before execution but has value `undefined`.
- `let name` exists in TDZ and throws if read early.
- It makes the three hoisting behaviors visible side by side in one scope box.

---

## 3. Lexical scope

**ID:** `lexical-scope`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "lexical-scope"`)

```js
let lang = "JS";

function outer() {
  let level = "outer";
  function inner() {
    let level2 = "inner";
    console.log(lang, level, level2);
  }
  inner();
}

outer();
```

### What it teaches

- A function looks up variables based on **where it was written**, not where it was called.
- `inner()` finds `level2` locally, `level` in `outer()`, and `lang` in Global.
- Each function call creates a new scope box that disappears when the call finishes.
- Nested diagram boxes make the lookup path easy to follow.

---

## 4. Closures

**ID:** `closure`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "closure"`)

```js
function makeCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}
const c = makeCounter();
console.log(c());
console.log(c());
```

### What it teaches

- `makeCounter()` creates a local `count`.
- The returned inner function keeps access to `count` after `makeCounter()` finishes.
- That retained link is a **closure**.
- Calling `c()` twice shows the same `count` changing from `0` to `1` to `2`.
- The diagram marks the remembered scope with a badge.

---

## 5. Loop: for with let

**ID:** `loop-let`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "loop-let"`)

```js
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 3000);
}
// prints: 0, 1, 2
```

### What it teaches

- `let` in a `for` header creates a fresh binding for each iteration.
- Each callback closes over its own `i`.
- The diagram shows three separate iteration scopes: `i = 0`, `i = 1`, `i = 2`.
- After three seconds the console output is `0`, `1`, `2`.

---

## 6. Loop: for with var

**ID:** `loop-var`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "loop-var"`)

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 3000);
}
// prints: 3, 3, 3
```

### What it teaches

- `var` creates one shared `i` in the surrounding scope.
- Every callback references that same variable, not a per-iteration copy.
- By the time callbacks run, the loop has finished and `i` is `3`.
- Comparing this lesson with `loop-let` explains the classic `let` vs `var` loop difference.

---

## 7. Loop: while counter

**ID:** `loop-while`<br>
**Diagram:** `src/diagrams/ScopeDiagram.jsx`<br>
**Custom-code tracer:** `src/utils/traceCode.js` (`case "loop-while"`)

```js
let n = 1;
while (n <= 3) {
  console.log(n);
  n++;
}
console.log("done");
```

### What it teaches

- A `while` loop re-checks its condition before every pass.
- The body must change the variable, here with `n++`, or the loop would never finish.
- The diagram follows `n` from `1` to `4` step by step.
- It shows why the loop stops at `4`: `4 <= 3` is false.

---

## 8. Event Loop (sync → micro → macro)

**ID:** `event-loop`<br>
**Diagram:** `src/diagrams/EventLoopDiagram.jsx`<br>
**Custom-code tracer:** none — this lesson uses fixed prewritten steps.

```js
console.log("A");
setTimeout(() => console.log("B"), 3000);
Promise.resolve().then(() => console.log("C"));
console.log("D");
```

### What it teaches

- Synchronous code runs first: `A`, then `D`.
- The `setTimeout` callback waits in Web APIs for 3 seconds, then moves to the Task Queue.
- The promise `.then` callback goes to the Microtask Queue.
- When the call stack is empty, the event loop drains microtasks before macrotasks.
- Final order: `A`, `D`, `C`, `B`.
- The console blinks **Waiting for timer** while the 3-second callback is pending.

---

## 9. Stack vs Heap: Primitives

**ID:** `stack-primitives`<br>
**Group:** Memory<br>
**Diagram:** `src/diagrams/StackHeapDiagram.jsx`<br>
**Custom-code tracer:** none — fixed prewritten steps.

```js
let a = 10;
let b = a;
b = 20;
```

### What it teaches

- Primitive values are stored directly where the variable lives.
- `b = a` copies the value, creating two independent boxes.
- Changing `b` does not change `a`.
- The diagram uses simple colored chips instead of heap addresses.

---

## 10. Stack vs Heap: Objects

**ID:** `stack-objects`<br>
**Group:** Memory<br>
**Diagram:** `src/diagrams/StackHeapDiagram.jsx`<br>
**Custom-code tracer:** none — fixed prewritten steps.

```js
const p = { name: "A" };
const q = p;
q.name = "B";
console.log(p.name);
```

### What it teaches

- Objects live in the Heap.
- Stack variables hold an address, shown as chips like `h1`.
- `q = p` copies the address, so both variables point to the same object.
- Mutating through `q` changes what `p` sees.
- The heap item flashes when the object changes.

---

## 11. Call Stack (push and pop)

**ID:** `call-stack`<br>
**Group:** Memory<br>
**Diagram:** `src/diagrams/StackHeapDiagram.jsx`<br>
**Custom-code tracer:** none — fixed prewritten steps.

```js
function c() { return 1; }
function b() { return c(); }
function a() { return b(); }
a();
```

### What it teaches

- Calling a function pushes a frame onto the stack.
- Returning pops the current frame off.
- Frames unwind in reverse order: `c`, then `b`, then `a`.
- The diagram stacks frames vertically so push/pop is visible.

---

## 12. Stack Overflow

**ID:** `stack-overflow`<br>
**Group:** Memory<br>
**Diagram:** `src/diagrams/StackHeapDiagram.jsx`<br>
**Custom-code tracer:** none — fixed prewritten steps.

```js
function f() { f(); }
f();
```

### What it teaches

- A recursive function with no base case keeps pushing frames.
- No frame can pop because no call ever returns.
- Eventually the engine stops with `Maximum call stack size exceeded`.
- The diagram shows repeated `f()` frames, an ellipsis, and an overflow banner.

---

## 13. Garbage Collection (intro)

**ID:** `gc-intro`<br>
**Group:** Memory<br>
**Diagram:** `src/diagrams/StackHeapDiagram.jsx`<br>
**Custom-code tracer:** none — fixed prewritten steps.

```js
let p = { name: "A" };
p = null;
```

### What it teaches

- The object initially lives in the Heap and `p` points to it.
- Setting `p = null` removes the only stack reference.
- With no references, the object becomes unreachable garbage.
- The diagram fades the heap object to gray, then marks it collected.

---

## Source map for lessons

| Lesson group | Lesson data | Diagram | Custom-code tracer |
|---|---|---|---|
| Scope & loops | `src/topics.js` | `src/diagrams/ScopeDiagram.jsx` | `src/utils/traceCode.js` |
| Event loop | `src/topics.js` | `src/diagrams/EventLoopDiagram.jsx` | Fixed steps only |
| Memory | `src/topics.js` | `src/diagrams/StackHeapDiagram.jsx` | Fixed steps only |
| All lessons | `src/topics.js` | Chosen by `topic.diagram` in `VisualizerLayout.jsx` | `src/runner.worker.js` for Run |

`src/diagrams/MemoryDiagram.jsx` is reserved for future memory lessons; current memory topics use `StackHeapDiagram.jsx`.

---

## Deployment

CodeLens is a static SPA; no backend is required.

Build command:

```bash
npm run build
```

Publish directory:

```text
dist
```

For Netlify, add `public/_redirects` with:

```text
/*    /index.html   200
```

For Render Static Site, add a Redirect/Rewrite rule:

```text
Source: /*
Destination: /index.html
Action: Rewrite
```

Netlify is the simplest option for this project. Render Static Site also works, especially if you want other services on the same platform.

---

## Notes

- The production build may warn that the main JS chunk is over 500 kB before gzip. This is expected mainly because Monaco and React are bundled; the build still succeeds.
- The diagram is not a full JavaScript interpreter. It is an educational model built from lesson steps and a small heuristic tracer.
- Run output is from the real worker; diagram steps are from the lesson model.
- Custom code is remembered per lesson tab during the current browser session.
