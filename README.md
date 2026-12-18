# CodeLens (JS Visualizer)

A small React + Vite app for learning JavaScript execution visually. It lets you pick a topic, step through a lesson, highlight the active line in code, see scope/variable state in a diagram, and run code in a sandboxed Web Worker.

## Changes made

- **Project structure**: added `components/`, `diagrams/`, `runner.worker.js`, and `topics.js` under `src/`.
- **Routing/shell**: kept `main.jsx` and `App.jsx` minimal; added router-based page rendering.
- **Screen layout**: full-height dark UI with a CSS grid (top bar, editor, output, diagram/note panel).
- **Run + worker**: Monaco editor code runs in a Web Worker; console output is captured; infinite loops are terminated after 3 seconds.
- **Topic data**: added lesson topics with code + step-by-step scope snapshots.
- **Stepper + highlight**: Prev/Next/Play/Pause/Reset controls, step counter, Monaco line highlight, and step explanation note.
- **Scope diagram**: recursive nested scope boxes with animated enter/exit, TDZ/undefined/value coloring, and closure badge.
- **Loop topics**: added `for`+`let`, `for`+`var`, and `while` lessons to show the `let` vs `var` difference clearly.

## Tech used

| Tech | Purpose |
|---|---|
| React 19 | UI components and state-driven rendering |
| Vite 8 | Dev server/build tooling; worker bundling via `new URL(..., import.meta.url)` |
| react-router-dom | Route setup (`/` -> visualizer page) |
| @monaco-editor/react | Code editor (VS Dark, JS) |
| framer-motion | Scope box layout/enter-exit animation (`motion`, `AnimatePresence`) |
| Web Worker (browser) | Runs user code off the main thread |
| CSS (`VisualizerPage.css`) | App layout/styling (dark theme, grid, panel/diagram styles) |
| Tailwind CSS (installed) | Available via Vite plugin/import; current UI styling is mainly custom CSS |

## How it works

### 1. App shell / routing
- `main.jsx` mounts React and imports global CSS.
- `App.jsx` renders `RouterProvider`.
- `router.jsx` maps `/` to `VisualizerPage`.
- `VisualizerPage.jsx` wraps the UI in `VisualizerProvider` and renders `VisualizerLayout`.

### 2. Shared state (`useVisualizer` + context)
- `hooks/useVisualizer.js` holds the app state in one place:
  - lesson: `topicId`, `stepIndex`, `isPlaying`
  - runner: `code`, `logs`
- It derives values instead of storing duplicates: `topic`, `steps`, `totalSteps`, `currentStep`.
- It exposes simple actions: `runCode`, `selectTopic`, `nextStep`, `prevStep`, `togglePlay`, `resetLesson`.
- `context/VisualizerContext.jsx` shares this via `useVisualizerContext()`.

### 3. Code execution (Run button / Ctrl+Enter)
- `runCode()` stops any previous run, clears logs, then creates `src/runner.worker.js`.
- The worker receives `{ code }` via `postMessage`.
- Inside the worker:
  - `console.log` / `console.error` are captured and posted back.
  - unhandled promise rejections are reported.
  - user code runs with indirect eval `(0, eval)(code)`.
  - runtime errors are caught and posted as `error` logs.
- The UI appends worker messages to the Output panel.
- A 3-second timeout terminates the worker and adds: `Stopped after 3 seconds.`

### 4. Stepper + editor highlight
- `Stepper.jsx` shows Prev/Play-Pause/Next/Reset and `Step X / Y`.
- Play mode uses `setInterval` (1500ms) to advance steps and cleans up on unmount.
- `Editor.jsx` mounts Monaco, registers `Ctrl/Cmd+Enter` to run, and highlights `currentStep.line` with a whole-line decoration (`active-line`).
- Editor becomes read-only while playing.

### 5. Topic/lesson data
- `topics.js` exports lesson objects: `id`, `title`, `diagram`, `code`, `steps`.
- Each step has `line`, `note`, and `scopes` (nested scope boxes).
- Variable values are strings (`"TDZ"`, `"undefined"`, `"0"`, `"ƒ"`, etc.) so the diagram can color by state.
- `TopicSelect.jsx` changes topic and resets code/steps/output through `selectTopic()`.

### 6. Scope diagram
- `ScopeDiagram.jsx` recursively renders scope boxes.
- `stateOf(value)` maps values to styles: `TDZ` (gray/warning), `undefined` (yellow), other values (green).
- `framer-motion` animates layout/enter/exit.
- Closure scopes are emphasized with a badge/highlighted border.

## File/folder responsibilities

```text
src/
  main.jsx                 # React entry; mounts App and imports index.css
  App.jsx                  # App shell; provides RouterProvider
  router.jsx               # Route definitions
  index.css                # Global CSS import (Tailwind import)
  topics.js                # Lesson content (code + step snapshots)

  pages/
    VisualizerPage.jsx     # Page wrapper; provides VisualizerProvider
    VisualizerPage.css     # Main layout/theme styles for visualizer

  components/
    VisualizerLayout.jsx   # Screen grid and panel composition
    TopicSelect.jsx        # Topic dropdown; loads topic code/steps
    Editor.jsx             # Monaco editor + line highlight + Ctrl/Cmd+Enter run
    OutputPanel.jsx        # Console-like output rendering
    Stepper.jsx            # Prev/Next/Play/Pause/Reset step controls

  context/
    VisualizerContext.jsx  # React context for shared visualizer state

  hooks/
    useVisualizer.js       # Core state/actions (run worker, step/play, topic select)

  diagrams/
    ScopeDiagram.jsx       # Nested scope visualization (implemented)
    EventLoopDiagram.jsx   # Placeholder (future)
    MemoryDiagram.jsx      # Placeholder (future)

  runner.worker.js         # Sandbox worker that executes user JS and posts logs
```

## Current topics

- TDZ (`let`/`const`)
- Hoisting (`var` vs `let` vs `function`)
- Lexical scope
- Closures
- Loop: `for` with `let`
- Loop: `for` with `var`
- Loop: `while` counter

## Run locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

## Notes

- The Run output panel shows worker console messages (`log`/`error`/`info`).
- The step diagram is lesson-driven (from `topics.js`), not an automatic JS interpreter trace.
- Event loop and memory diagram components are scaffolded but not implemented yet.
