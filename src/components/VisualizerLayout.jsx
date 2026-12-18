import CodeEditor from "./Editor";
import EditorTabs from "./EditorTabs";
import ConsolePanel from "./ConsolePanel";
import TopicSelect from "./TopicSelect";
import Stepper from "./Stepper";
import ScopeDiagram from "../diagrams/ScopeDiagram";
import EventLoopDiagram from "../diagrams/EventLoopDiagram";
import StackHeapDiagram from "../diagrams/StackHeapDiagram";
import MemoryDiagram from "../diagrams/MemoryDiagram";
import { useVisualizerContext } from "../hooks/useVisualizerContext";
import { CheckIcon, CodeIcon, ErrorIcon, InfoIcon, PlayIcon } from "./Icons";

const panel = "relative flex overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]";

function Diagram({ topic, step }) {
  if (topic.diagram === "scope") return <ScopeDiagram scopes={step?.scopes ?? []} />;
  if (topic.diagram === "eventloop") return <EventLoopDiagram step={step} />;
  if (topic.diagram === "stackheap") return <StackHeapDiagram step={step} />;
  if (topic.diagram === "memory") return <MemoryDiagram step={step} />;
  return (
    <div className="flex h-full w-full items-center justify-center gap-2 p-4 text-center text-[12px] text-slate-400">
      <InfoIcon className="h-4 w-4" />
      No diagram for this topic.
    </div>
  );
}

function StatusChip({ isRunning, issueCount }) {
  if (isRunning) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Running
      </span>
    );
  }
  if (issueCount > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-medium text-rose-700">
        <ErrorIcon className="h-3 w-3" />
        {issueCount} issue{issueCount === 1 ? "" : "s"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">
      <CheckIcon className="h-3 w-3" />
      Ready
    </span>
  );
}

export default function VisualizerLayout() {
  const {
    runCode,
    topic,
    currentStep,
    files,
    counts,
    isRunning,
    isCustomCode,
    loadExampleCode,
    stepIndex,
    totalSteps,
    traceNotice,
  } = useVisualizerContext();
  const issueCount = counts.errors + counts.warnings;

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-[#f6f8fb]">
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
            <CodeIcon className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold tracking-[-0.01em] text-slate-900">CodeLens</div>
            <div className="hidden text-[10px] text-slate-500 sm:block">JavaScript visualizer</div>
          </div>
        </div>

        <span className="hidden h-8 w-px bg-slate-200 lg:block" />
        <TopicSelect />

        <div className="ml-auto flex items-center gap-2">
          <StatusChip isRunning={isRunning} issueCount={issueCount} />
          <button
            type="button"
            onClick={runCode}
            disabled={isRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-default disabled:opacity-60"
          >
            <PlayIcon className="h-3.5 w-3.5" />
            {isRunning ? "Running…" : "Run"}
          </button>
        </div>

        <div className="flex w-full items-center lg:w-auto lg:pl-1">
          <Stepper />
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto p-3 lg:overflow-hidden">
        <div className="grid min-h-full gap-3 lg:h-full lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.85fr)]">
          <div className="flex min-h-[560px] flex-col gap-3 lg:min-h-0">
            <section className={`${panel} flex min-h-[320px] flex-1 flex-col`}>
              <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-slate-50 px-3">
                <span className="py-2 text-[11px] font-semibold text-slate-700">Editor</span>
                <EditorTabs />
                {isCustomCode && (
                  <button
                    type="button"
                    onClick={loadExampleCode}
                    title="Replace your code with this lesson's example"
                    className="mr-1 shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
                  >
                    Load example
                  </button>
                )}
                <span className="ml-auto hidden font-mono text-[10px] text-slate-400 xl:block">
                  Ctrl/? + Enter
                </span>
              </div>
              <div className="min-h-0 flex-1 bg-white">
                <CodeEditor />
              </div>
            </section>
            <section className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]" aria-live="polite">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                What's happening
              </div>
              <p className="m-0 text-[13px] leading-relaxed text-slate-700">
                {currentStep?.note ?? "Select a topic and use Next to step through the lesson."}
              </p>
              {traceNotice && (
                <p className="m-0 mt-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
                  <span className="font-semibold">Playground note:</span> {traceNotice}
                </p>
              )}
            </section>
            <ConsolePanel />
          </div>

          <section className={`${panel} min-h-[420px] flex-col lg:min-h-0`}>
            <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
              <h2 className="truncate text-[12px] font-semibold text-slate-800">{topic.title}</h2>
              <span className="ml-auto rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                {isCustomCode ? "Your code" : "Live"}
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-white p-3">
              <Diagram topic={topic} step={currentStep} />
            </div>
                      </section>
        </div>
      </main>

      <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 bg-white px-4 py-1.5 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Code space ready
        </span>
        <span className="hidden sm:inline">
          {files.length} file{files.length === 1 ? "" : "s"} open
        </span>
        <span className="ml-auto hidden md:inline">
          Step {totalSteps === 0 ? 0 : stepIndex + 1} of {totalSteps}
        </span>
      </footer>
    </div>
  );
}
