import { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { useVisualizerContext } from "../hooks/useVisualizerContext";

const defineTheme = (monaco) => {
  monaco.editor.defineTheme("codelens-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "94a3b8", fontStyle: "italic" },
      { token: "keyword", foreground: "0369a1" },
      { token: "string", foreground: "047857" },
      { token: "number", foreground: "b45309" },
      { token: "delimiter", foreground: "64748b" },
    ],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#1e293b",
      "editorLineNumber.foreground": "#94a3b8",
      "editorLineNumber.activeForeground": "#475569",
      "editor.lineHighlightBackground": "#ecfdf5",
      "editor.selectionBackground": "#a7f3d0",
      "editor.inactiveSelectionBackground": "#d1fae5",
      "editorCursor.foreground": "#059669",
      "editorIndentGuide.background1": "#e2e8f0",
      "editorWhitespace.foreground": "#e2e8f0",
      "editorWidget.background": "#ffffff",
      "editorWidget.border": "#e2e8f0",
      "scrollbarSlider.background": "#cbd5e180",
      "scrollbarSlider.hoverBackground": "#94a3b8aa",
      "scrollbarSlider.activeBackground": "#64748bcc",
    },
  });
};

export default function CodeEditor() {
  const { code, setCode, runCode, currentStep, isPlaying, activeFileId, isTopicFile } = useVisualizerContext();
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const runCodeRef = useRef(runCode);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    runCodeRef.current = runCode;
  }, [runCode]);

  const handleMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runCodeRef.current());
    setIsReady(true);
  };

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    const line = isTopicFile ? currentStep?.line : null;
    const validLine = line && model && line <= model.getLineCount() ? line : null;
    const decoration = validLine
      ? [{ range: new monaco.Range(validLine, 1, validLine, 1), options: { isWholeLine: true, className: "bg-emerald-100" } }]
      : [];

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, decoration);
    if (validLine) editor.revealLineInCenter(validLine);
  }, [isTopicFile, code, currentStep, isReady]);

  return (
    <Editor
      height="100%"
      path={activeFileId}
      defaultLanguage="javascript"
      theme="codelens-light"
      value={code}
      onChange={(value) => setCode(value ?? "")}
      beforeMount={defineTheme}
      onMount={handleMount}
      loading={
        <div className="flex h-full items-center justify-center font-sans text-[12px] text-slate-400">
          Loading editor…
        </div>
      }
      options={{
        minimap: { enabled: false },
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        fontSize: 13,
        lineHeight: 22,
        padding: { top: 12, bottom: 12 },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        readOnly: isPlaying,
        tabSize: 2,
        wordWrap: "on",
        lineNumbersMinChars: 3,
        glyphMargin: false,
        folding: false,
        overviewRulerLanes: 0,
        hideCursorInOverviewRuler: true,
        renderLineHighlight: "line",
        smoothScrolling: true,
        cursorBlinking: "smooth",
        scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
      }}
    />
  );
}
