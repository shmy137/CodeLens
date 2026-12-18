import { AnimatePresence, motion } from "framer-motion";

const COLORS = ["#4ade80", "#60a5fa", "#f472b6", "#fbbf24", "#a78bfa"];

const colorOf = (id, heap) => {
  const index = heap.findIndex((item) => item.id === id);
  return COLORS[Math.max(0, index) % COLORS.length];
};

function VarRow({ variable, heap }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2 py-1.5">
      <span className="font-mono text-[11px] font-semibold text-slate-700">{variable.name}</span>
      {variable.ref ? (
        <span
          className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-900"
          style={{ backgroundColor: colorOf(variable.ref, heap) }}
        >
          → {variable.ref}
        </span>
      ) : (
        <span className="font-mono text-[11px] text-emerald-700">{variable.value}</span>
      )}
    </div>
  );
}

function StackFrame({ frame, heap }) {
  if (frame.ellipsis) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="rounded-lg border border-dashed border-slate-300 bg-slate-100 px-3 py-2 text-center font-mono text-[12px] text-slate-500"
      >
        …
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.2 }}
      className="rounded-lg border-2 border-slate-600 bg-slate-50 px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
    >
      <div className="mb-1.5 text-[11px] font-bold text-slate-800">{frame.frame}</div>
      <div className="flex flex-col gap-1">
        {(frame.vars ?? []).length === 0 ? (
          <span className="font-mono text-[10px] italic text-slate-400">(no variables)</span>
        ) : (
          frame.vars.map((variable) => (
            <VarRow key={variable.name} variable={variable} heap={heap} />
          ))
        )}
      </div>
    </motion.div>
  );
}

export default function StackHeapDiagram({ step }) {
  const stack = step?.stack ?? [];
  const heap = step?.heap ?? [];
  const overflow = Boolean(step?.overflow);

  return (
    <div className="grid min-h-full gap-3 md:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2">
          <h3 className="text-[12px] font-bold text-slate-800">Stack</h3>
          <span className="text-[10px] text-slate-500">(fast, automatic)</span>
        </div>
        <div className="flex min-h-[260px] flex-col gap-2">
          <AnimatePresence initial={false}>
            {stack.map((frame) => (
              <StackFrame key={frame.id ?? frame.frame} frame={frame} heap={heap} />
            ))}
          </AnimatePresence>
          {overflow && (
            <div className="rounded-lg bg-rose-600 px-3 py-2 text-[12px] font-bold text-white">
              Maximum call stack size exceeded
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2">
          <h3 className="text-[12px] font-bold text-slate-800">Heap</h3>
          <span className="text-[10px] text-slate-500">(big, shared, cleaned by GC)</span>
        </div>
        <div className="flex min-h-[260px] flex-wrap content-start gap-3">
          <AnimatePresence initial={false}>
            {heap.length === 0 ? (
              <motion.div
                key="heap-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex w-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white/70 px-3 py-6 text-center text-[11px] text-slate-400"
              >
                No heap objects yet
              </motion.div>
            ) : (
              heap.map((item) => {
                const color = colorOf(item.id, heap);
                const stateClass = item.unreachable
                  ? "border-slate-300 bg-slate-200 text-slate-500"
                  : item.collected
                    ? "border-slate-200 bg-white text-slate-400 opacity-50 line-through"
                    : "bg-white text-slate-800";
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.2 }}
                    className={`relative mt-2 min-w-[150px] rounded-lg border-2 px-3 py-3 font-mono text-[11px] shadow-[0_1px_2px_rgba(15,23,42,0.06)] ${stateClass} ${
                      item.changed ? "animate-[sh-flash_0.8s_ease-in-out]" : ""
                    }`}
                    style={{ borderColor: item.unreachable || item.collected ? undefined : color }}
                  >
                    <span
                      className="absolute -top-2.5 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-slate-900"
                      style={{ backgroundColor: item.unreachable || item.collected ? "#cbd5e1" : color }}
                    >
                      {item.id}
                    </span>
                    {item.label}
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
