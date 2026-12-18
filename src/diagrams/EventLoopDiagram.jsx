import { AnimatePresence, LayoutGroup, motion } from "framer-motion";

const tone = {
  sync: "border-sky-200 bg-sky-50 text-sky-800",
  timer: "border-amber-200 bg-amber-50 text-amber-800",
  micro: "border-violet-200 bg-violet-50 text-violet-800",
  macro: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

function Block({ item }) {
  return (
    <motion.div
      layout
      layoutId={item.id}
      initial={{ opacity: 0, y: 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.7 }}
      className={`rounded-md border px-2 py-1.5 font-mono text-[11px] leading-tight shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${tone[item.tone] ?? tone.sync}`}
    >
      {item.label}
    </motion.div>
  );
}

function Column({ title, subtitle, items, active }) {
  return (
    <div
      className={`min-w-0 rounded-xl border p-2.5 transition-colors ${
        active ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200 bg-slate-50"
      }`}
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <div className="text-[11px] font-semibold text-slate-800">{title}</div>
        <div className="text-[9px] uppercase tracking-[0.12em] text-slate-400">{subtitle}</div>
      </div>
      <div className="flex min-h-[112px] flex-col gap-1.5">
        <AnimatePresence initial={false} mode="popLayout">
          {items.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-md border border-dashed border-slate-200 bg-white/70 px-2 py-3 text-center text-[10px] text-slate-400"
            >
              empty
            </motion.div>
          ) : (
            items.map((item) => <Block key={item.id} item={item} />)
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function EventLoopDiagram({ step }) {
  const stack = step?.stack ?? [];
  const webApis = step?.webApis ?? [];
  const micro = step?.micro ?? [];
  const macro = step?.macro ?? [];
  const output = step?.output ?? [];
  const pick = step?.loopPick;

  return (
    <LayoutGroup>
      <div className="flex min-h-full flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-sky-200 bg-sky-100" />sync / stack</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-amber-200 bg-amber-100" />web API</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-violet-200 bg-violet-100" />microtask</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-emerald-200 bg-emerald-100" />macrotask</span>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-stretch">
          <Column title="Call Stack" subtitle="runs now" items={stack} active={false} />

          <div className="flex items-center justify-center">
            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                pick ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-500"
              }`}
              title="Event loop checks microtasks first, then one macrotask"
            >
              <motion.span
                aria-hidden="true"
                animate={{ rotate: pick ? 360 : 0 }}
                transition={{ repeat: pick ? Infinity : 0, duration: 1.4, ease: "linear" }}
                className="inline-block text-sm leading-none"
              >
                ↻
              </motion.span>
              Event Loop
              {pick && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] normal-case tracking-normal">{pick} first</span>}
            </div>
          </div>

          <Column title="Web APIs" subtitle="browser" items={webApis} active={false} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Column title="Microtask Queue" subtitle="promises" items={micro} active={pick === "micro"} />
          <Column title="Task Queue" subtitle="timers" items={macro} active={pick === "macro"} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold text-slate-800">Console output</div>
            <div className="text-[9px] uppercase tracking-[0.12em] text-slate-400">order matters</div>
          </div>
          <div className="flex min-h-[38px] flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {output.length === 0 ? (
                <motion.div key="out-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-slate-400">
                  (no output yet)
                </motion.div>
              ) : (
                output.map((value, index) => (
                  <motion.div
                    key={`${index}-${value}`}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-800"
                  >
                    {value}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </LayoutGroup>
  );
}
