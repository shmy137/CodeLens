import { useVisualizerContext } from "../hooks/useVisualizerContext";
import { ChevronDownIcon, CodeIcon } from "./Icons";

export default function TopicSelect() {
  const { topics, topic, selectTopic } = useVisualizerContext();
  const renderOption = (item) => (
    <option key={item.id} value={item.id}>
      {item.title}
    </option>
  );
  const grouped = topics.filter((item) => item.group === "Memory");
  const ungrouped = topics.filter((item) => item.group !== "Memory");

  return (
    <label className="flex min-w-0 items-center gap-2">
      <CodeIcon className="hidden h-4 w-4 text-emerald-600 sm:block" />
      <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:inline">
        Lesson
      </span>
      <span className="relative min-w-0">
        <select
          className="w-full min-w-[160px] cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-3 pr-8 text-[12px] font-medium text-slate-800 transition hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          value={topic.id}
          onChange={(event) => selectTopic(event.target.value)}
          aria-label="Lesson topic"
        >
          {ungrouped.map(renderOption)}
          {grouped.length > 0 && <optgroup label="Memory">{grouped.map(renderOption)}</optgroup>}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </span>
    </label>
  );
}
