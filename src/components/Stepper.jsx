import { useEffect } from "react";
import { useVisualizerContext } from "../hooks/useVisualizerContext";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon, ResetIcon } from "./Icons";

const control =
  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-600";

export default function Stepper() {
  const { stepIndex, totalSteps, isPlaying, togglePlay, nextStep, prevStep, resetLesson } = useVisualizerContext();

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= totalSteps - 1) return;

    const id = setInterval(nextStep, 1500);
    return () => clearInterval(id);
  }, [isPlaying, stepIndex, totalSteps, nextStep]);

  const atStart = stepIndex <= 0;
  const atEnd = totalSteps === 0 || stepIndex >= totalSteps - 1;

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-1"
      aria-label="Step controls"
    >
      <button type="button" className={control} onClick={prevStep} disabled={atStart}>
        <ChevronLeftIcon className="h-3.5 w-3.5" />
        Prev
      </button>
      <button type="button" className={control} onClick={togglePlay} disabled={atEnd && !isPlaying}>
        {isPlaying ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
        {isPlaying ? "Pause" : "Play"}
      </button>
      <button type="button" className={control} onClick={nextStep} disabled={atEnd}>
        Next
        <ChevronRightIcon className="h-3.5 w-3.5" />
      </button>
      <span className="mx-1 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] tabular-nums text-slate-700">
        {totalSteps === 0 ? 0 : stepIndex + 1} / {totalSteps}
      </span>
      <div className="ml-1 border-l border-slate-200 pl-1">
        <button type="button" className={control} onClick={resetLesson} title="Reset steps" aria-label="Reset steps">
          <ResetIcon className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>
    </div>
  );
}
