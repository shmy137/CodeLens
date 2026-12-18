import { AnimatePresence, motion } from "framer-motion";

const BORDER_COLORS = ["#0284c7", "#059669", "#d97706", "#7c3aed", "#e11d48"];

const VAR_STATES = {
  tdz: {
    box: "border-slate-300 bg-slate-100 text-slate-600",
    value: "text-slate-600",
  },
  undef: {
    box: "border-amber-300 bg-amber-50 text-amber-800",
    value: "text-amber-700",
  },
  value: {
    box: "border-emerald-300 bg-emerald-50 text-emerald-800",
    value: "text-emerald-700",
  },
};

function stateOf(value) {
  if (value === "TDZ") return "tdz";
  if (value === "undefined") return "undef";
  return "value";
}

function displayValue(value) {
  if (value === "TDZ") return "⚠️ TDZ";
  return value;
}

function ScopeBox({ scope, depth = 0, path }) {
  const borderColor = BORDER_COLORS[depth % BORDER_COLORS.length];
  const isClosure = Boolean(scope.badge) || /closure/i.test(scope.name);
  const vars = Object.entries(scope.vars || {});

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className={`min-w-[220px] max-w-full rounded-[10px] border-2 px-3 py-2.5 ${
        isClosure
          ? "bg-violet-50 shadow-[0_0_0_1px_rgba(124,58,237,0.15),0_8px_24px_rgba(124,58,237,0.08)]"
          : "bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
      }`}
      style={{ borderColor, marginLeft: depth * 10 }}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h4 className="m-0 text-sm font-bold text-slate-800">{scope.name}</h4>
        {scope.badge && (
          <span className="rounded-full border border-violet-200 bg-violet-100 px-2 py-0.5 text-[11px] text-violet-700">
            {scope.badge}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        {vars.length === 0 ? (
          <div className="border border-transparent bg-transparent py-1.5 pr-2 pl-0 font-mono text-[13px] italic text-slate-400">
            (empty)
          </div>
        ) : (
          vars.map(([key, value]) => {
            const state = stateOf(value);
            return (
              <motion.div
                layout
                key={`${path}-${key}`}
                className={`rounded-md border px-2 py-1.5 font-mono text-[13px] ${VAR_STATES[state].box}`}
              >
                <span className="text-slate-700">{key}</span>
                <span className="text-slate-400">: </span>
                <span className={`font-semibold ${VAR_STATES[state].value}`}>{displayValue(value)}</span>
              </motion.div>
            );
          })
        )}
      </div>
      {scope.children?.length > 0 && (
        <div className="mt-2.5 flex flex-col gap-2.5">
          <AnimatePresence initial={false}>
            {scope.children.map((child, i) => (
              <ScopeBox
                key={`${path}-${child.name}-${i}`}
                scope={child}
                depth={depth + 1}
                path={`${path}-${child.name}-${i}`}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

export default function ScopeDiagram({ scopes }) {
  const list = scopes ?? [];

  return (
    <div className="flex min-h-full flex-col gap-3">
      <div className="flex flex-wrap gap-x-4 gap-y-2.5 pt-0.5 pb-1.5 text-xs text-slate-500" aria-label="Legend">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-slate-200 bg-slate-300" />
          TDZ (not usable yet)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-slate-200 bg-amber-300" />
          undefined
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-slate-200 bg-emerald-300" />
          has value
        </span>
      </div>

      <div className="flex flex-col items-start gap-3">
        <AnimatePresence initial={false}>
          {list.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-full w-full min-h-[120px] items-center justify-center p-4 text-center text-[13px] text-slate-400"
            >
              No scope data for this step.
            </motion.div>
          ) : (
            list.map((scope, i) => (
              <ScopeBox key={`${scope.name}-${i}`} scope={scope} depth={0} path={`${scope.name}-${i}`} />
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
