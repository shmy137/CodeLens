import { useState } from "react";
import { useVisualizerContext } from "../hooks/useVisualizerContext";
import { CheckIcon, ErrorIcon, InfoIcon, TerminalIcon, TrashIcon, WarningIcon } from "./Icons";

const levels = {
  log: { icon: TerminalIcon, text: "text-slate-700", iconText: "text-slate-400" },
  debug: { icon: InfoIcon, text: "text-slate-500", iconText: "text-slate-400" },
  info: { icon: InfoIcon, text: "text-sky-700", iconText: "text-sky-600" },
  warn: { icon: WarningIcon, text: "text-amber-700", iconText: "text-amber-600" },
  error: { icon: ErrorIcon, text: "text-rose-700", iconText: "text-rose-600" },
  system: { icon: CheckIcon, text: "text-emerald-700", iconText: "text-emerald-600" },
};

const filters = [
  { id: "all", label: "All" },
  { id: "errors", label: "Errors" },
  { id: "output", label: "Output" },
];

const isVisible = (filter, level) => {
  if (filter === "errors") return level === "error" || level === "warn";
  if (filter === "output") return ["log", "debug", "info", "system"].includes(level);
  return true;
};

const emptyMessage = (filter, hasEntries) => {
  if (filter === "errors") {
    return hasEntries ? "No warnings or errors in the visible run." : "No issues yet. Run your code to check it.";
  }
  if (filter === "output") return "Use console.log() to print a value here.";
  return "Run your code to see output and errors here.";
};

function Entry({ entry }) {
  const level = levels[entry.level] ?? levels.log;
  const Icon = level.icon;

  return (
    <div className="flex gap-2.5 border-b border-slate-100 py-2 last:border-0">
      <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${level.iconText}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={`whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed ${level.text}`}>
            {entry.text}
          </span>
          {entry.line != null && (
            <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-px font-mono text-[10px] text-slate-500">
              line {entry.line}
              {entry.column != null ? `:${entry.column}` : ""}
            </span>
          )}
          <span className="ml-auto font-mono text-[10px] tabular-nums text-slate-400">{entry.time}</span>
        </div>
        {entry.hint && (
          <p className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-sans text-[11px] leading-relaxed text-amber-800">
            {entry.hint}
          </p>
        )}
      </div>
    </div>
  );
}

export default function ConsolePanel() {
  const { entries, counts, clearConsole, isRunning, pendingCount } = useVisualizerContext();
  const [filter, setFilter] = useState("all");
  const visible = entries.filter((entry) => isVisible(filter, entry.level));
  const issueCount = counts.errors + counts.warnings;

  return (
    <section className="flex h-[220px] shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <TerminalIcon className="h-4 w-4 text-slate-500" />
        <h2 className="text-[12px] font-semibold text-slate-800">Console</h2>
        {isRunning && pendingCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
            <span className="h-3 w-1.5 rounded-sm bg-amber-500 animate-[caret-blink_1s_step-end_infinite]" />
            Waiting for timer
          </span>
        ) : isRunning ? (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
            Running
          </span>
        ) : issueCount > 0 ? (
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
            {issueCount} issue{issueCount === 1 ? "" : "s"}
          </span>
        ) : (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
            Clean
          </span>
        )}

        <div className="ml-auto flex items-center gap-1">
          <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={filter === item.id}
                className={`rounded px-2 py-1 text-[10px] font-medium uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 ${
                  filter === item.id ? "bg-slate-200 text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mx-1 h-4 w-px bg-slate-200" />
          <button
            type="button"
            onClick={clearConsole}
            disabled={entries.length === 0}
            aria-label="Clear console"
            title="Clear console"
            className="rounded p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:cursor-default disabled:opacity-40"
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-3 py-1.5" role="log" aria-live="polite">
        {visible.length === 0 ? (
          <div className="flex min-h-[130px] items-center justify-center px-4 text-center font-sans text-[12px] text-slate-400">
            {emptyMessage(filter, entries.length > 0)}
          </div>
        ) : (
          visible.map((entry, index) => <Entry key={`${entry.id}-${index}`} entry={entry} />)
        )}
        {pendingCount > 0 && (
          <div className="flex items-center gap-2 py-2 font-sans text-[11px] text-amber-700">
            <span className="inline-block h-3 w-1.5 rounded-sm bg-amber-500 animate-[caret-blink_1s_step-end_infinite]" aria-hidden="true" />
            Waiting for timer to finish…
          </div>
        )}
      </div>
    </section>
  );
}
