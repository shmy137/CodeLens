import { useVisualizerContext } from "../hooks/useVisualizerContext";
import { CloseIcon, FileIcon, PlusIcon } from "./Icons";

export default function EditorTabs() {
  const { files, activeFileId, selectFile, addFile, closeFile } = useVisualizerContext();

  return (
    <div className="flex min-h-[41px] min-w-0 flex-1 items-end gap-1 overflow-x-auto px-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {files.map((file) => {
        const active = file.id === activeFileId;
        const closable = !file.topicId && files.length > 1;

        return (
          <div
            key={file.id}
            className={`group flex shrink-0 items-center gap-1 rounded-t-lg border border-b-0 px-2.5 py-2 text-[12px] transition-colors ${
              active
                ? "-mb-px border-slate-200 bg-white text-slate-900"
                : "border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            <button
              type="button"
              onClick={() => selectFile(file.id)}
              className="flex min-w-0 items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
              title={file.name}
            >
              <FileIcon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-emerald-600" : "text-slate-400"}`} />
              <span className="max-w-[140px] truncate">{file.name}</span>
            </button>
            {closable && (
              <button
                type="button"
                onClick={() => closeFile(file.id)}
                aria-label={`Close ${file.name}`}
                title={`Close ${file.name}`}
                className="rounded p-0.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={addFile}
        aria-label="Add new page"
        title="Add new page"
        className="mb-1 flex shrink-0 items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 transition hover:border-emerald-400 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
      >
        <PlusIcon className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">New page</span>
      </button>
    </div>
  );
}
