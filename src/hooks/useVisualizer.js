import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { topics } from "../topics";
import { traceCodeForTopic } from "../utils/traceCode";

const DEFAULT_TOPIC = topics[0];
const FALLBACK_RUN_MS = 9000;
export const topicFileId = (topicId) => `file:///lesson/${topicId}.js`;
const makeTopicFile = (topic) => ({
  id: topicFileId(topic.id),
  name: `${topic.id}.js`,
  code: topic.code,
  topicId: topic.id,
});

export function useVisualizer() {
  const [topicId, setTopicId] = useState(DEFAULT_TOPIC.id);
  const [rawStepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [files, setFiles] = useState([makeTopicFile(DEFAULT_TOPIC)]);
  const [activeFileId, setActiveFileId] = useState(topicFileId(DEFAULT_TOPIC.id));
  const [entries, setEntries] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const workerRef = useRef(null);
  const timerRef = useRef(null);
  const runIdRef = useRef(0);
  const fileCountRef = useRef(1);
  const entryCountRef = useRef(0);

  const topic = topics.find((t) => t.id === topicId) ?? DEFAULT_TOPIC;
  const activeFile = files.find((file) => file.id === activeFileId) ?? files[0];
  const lessonFile = files.find((file) => file.topicId === topicId) ?? files[0];
  const code = activeFile?.code ?? "";
  const isTopicFile = activeFileId === lessonFile?.id;
  const isCustomCode = lessonFile?.code !== topic.code;
  const isFixedDiagram = topic.diagram === "eventloop" || topic.diagram === "stackheap";
  const traced = useMemo(
    () => (isFixedDiagram ? { status: "unsupported" } : traceCodeForTopic(topic.id, lessonFile?.code ?? "")),
    [isFixedDiagram, topic.id, lessonFile?.code],
  );
  const steps = traced.status === "ok" ? traced.steps : topic.steps ?? [];
  const fixedNotice = topic.diagram === "eventloop"
    ? "event-loop"
    : "stack/heap";
  const traceNotice = isFixedDiagram
    ? isCustomCode
      ? `Playground trace doesn't work for custom ${fixedNotice} code. This lesson uses the pre-written example only. You can still run your code and view output in the console.`
      : null
    : traced.status === "ok"
      ? null
      : traced.status === "empty"
        ? "Type code in main.js to generate a step-by-step trace for this lesson."
        : `Playground trace doesn't work for this custom code. Step-by-step view works only for the lesson's pre-written code pattern. ${traced.reason ? `${traced.reason} ` : ""}Run/Console still works.`;
  const totalSteps = steps.length;
  const stepIndex = Math.min(rawStepIndex, Math.max(0, totalSteps - 1));
  const currentStep = steps[stepIndex] ?? null;

  const counts = useMemo(
    () => ({
      errors: entries.filter((entry) => entry.level === "error").length,
      warnings: entries.filter((entry) => entry.level === "warn").length,
      logs: entries.filter((entry) => ["log", "info", "debug"].includes(entry.level)).length,
    }),
    [entries]
  );

  const pushEntry = useCallback((entry) => {
    entryCountRef.current += 1;
    setEntries((prev) => [
      ...prev,
      { id: entryCountRef.current, time: new Date().toLocaleTimeString([], { hour12: false }), ...entry },
    ]);
  }, []);

  const stopRun = useCallback(() => {
    runIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    clearTimeout(timerRef.current);
    timerRef.current = null;
    setIsRunning(false);
    setPendingCount(0);
  }, []);

  const closeRun = useCallback((worker) => {
    runIdRef.current += 1;
    clearTimeout(timerRef.current);
    timerRef.current = null;
    worker.terminate();
    if (workerRef.current === worker) workerRef.current = null;
    setIsRunning(false);
    setPendingCount(0);
  }, []);

  const runCode = useCallback(() => {
    stopRun();
    const runId = runIdRef.current;
    setEntries([]);
    setIsRunning(true);

    const worker = new Worker(new URL("../runner.worker.js", import.meta.url), { type: "module" });
    workerRef.current = worker;

    worker.onmessage = (event) => {
      if (runId !== runIdRef.current) return;
      if (event.data.internal === "pending") {
        setPendingCount(event.data.pending ?? 0);
        return;
      }
      pushEntry(event.data);
      if (event.data.done) closeRun(worker);
    };
    worker.onerror = (event) => {
      pushEntry({ level: "error", text: event.message || "Worker error" });
      stopRun();
    };
    worker.postMessage({
      code,
      activeName: activeFile.name,
      files: files.map(({ name, code }) => ({ name, code })),
    });

    timerRef.current = setTimeout(() => {
      if (runId !== runIdRef.current) return;
      closeRun(worker);
      pushEntry({ level: "system", text: "Sandbox stopped after 8 seconds." });
    }, FALLBACK_RUN_MS);
  }, [activeFile.name, closeRun, code, files, pushEntry, stopRun]);

  const setCode = useCallback(
    (value) => {
      setFiles((prev) => prev.map((file) => (file.id === activeFileId ? { ...file, code: value } : file)));
    },
    [activeFileId]
  );

  const selectTopic = useCallback(
    (id) => {
      const next = topics.find((item) => item.id === id);
      if (!next) return;
      stopRun();
      setFiles((prev) => {
        const targetId = topicFileId(next.id);
        return prev.some((file) => file.id === targetId) ? prev : [...prev, makeTopicFile(next)];
      });
      setTopicId(next.id);
      setActiveFileId(topicFileId(next.id));
      setStepIndex(0);
      setIsPlaying(false);
      setEntries([]);
    },
    [stopRun]
  );

  const selectFile = useCallback(
    (id) => {
      const file = files.find((item) => item.id === id);
      if (!file) return;
      if (file.topicId && file.topicId !== topicId) {
        selectTopic(file.topicId);
        return;
      }
      setActiveFileId(id);
      setIsPlaying(false);
    },
    [files, selectTopic, topicId]
  );

  const addFile = useCallback(() => {
    fileCountRef.current += 1;
    const name = `page-${fileCountRef.current}.js`;
    const file = { id: `file:///${name}`, name, code: "" };
    setFiles((prev) => [...prev, file]);
    setActiveFileId(file.id);
    setIsPlaying(false);
  }, []);

  const closeFile = useCallback(
    (id) => {
      const file = files.find((item) => item.id === id);
      if (file?.topicId || files.length === 1) return;
      const index = files.findIndex((item) => item.id === id);
      const next = files.filter((item) => item.id !== id);
      setFiles(next);
      if (id === activeFileId) setActiveFileId(next[Math.min(index, next.length - 1)].id);
    },
    [activeFileId, files]
  );

  const clearConsole = useCallback(() => setEntries([]), []);

  const loadExampleCode = useCallback(() => {
    setFiles((prev) =>
      prev.map((file) => (file.topicId === topic.id ? { ...file, code: topic.code } : file)),
    );
    setActiveFileId(topicFileId(topic.id));
    setIsPlaying(false);
  }, [topic]);

  const nextStep = useCallback(() => {
    setStepIndex((i) => {
      const last = Math.max(0, steps.length - 1);
      if (i >= last) {
        setIsPlaying(false);
        return last;
      }
      return i + 1;
    });
  }, [steps.length]);

  const prevStep = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((playing) => {
      if (!playing && stepIndex >= totalSteps - 1) return false;
      return !playing;
    });
  }, [stepIndex, totalSteps]);

  const resetLesson = useCallback(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, []);

  useEffect(() => () => stopRun(), [stopRun]);

  return {
    topics,
    topic,
    stepIndex,
    isPlaying,
    steps,
    totalSteps,
    currentStep,
    traceNotice,
    files,
    activeFileId,
    activeFile,
    code,
    isTopicFile,
    isCustomCode,
    setCode,
    selectFile,
    addFile,
    closeFile,
    entries,
    counts,
    isRunning,
    pendingCount,
    clearConsole,
    runCode,
    selectTopic,
    loadExampleCode,
    nextStep,
    prevStep,
    togglePlay,
    resetLesson,
  };
}
