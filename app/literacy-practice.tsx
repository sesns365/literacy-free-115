"use client";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import {
  Home,
  Mic,
  CheckCircle2,
  XCircle,
  Headphones,
  BookOpen,
  FileText,
  ScanText,
  Tags,
  ListOrdered,
  Pause,
  RotateCcw,
  ImageIcon,
  MessageSquare,
  ArrowLeftRight,
  UserRoundCheck,
  RefreshCw,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import {
  loadPracticePending,
  savePracticePending,
  clearPracticePending,
  reconcilePracticePending,
  type PracticePending,
  type PracticePendingPayload,
} from "@/lib/practice-pending";
import type { StudentApi } from "@/lib/student-preview-api";
import { getBook } from "@/lib/curriculum";
import { focusQuestion } from "@/lib/focus-question";
import {
  PRACTICE_MODES,
  SELECTABLE_PRACTICE_MODES,
  PRACTICE_MODE_GROUPS,
  practiceLabels,
  sentenceAutoSpeechEnabled,
  type PracticeMode,
  type PracticeModeGroup,
} from "@/lib/practice-settings";
import { speakText, cancelSpeech } from "@/lib/practice-speech";
import { recognitionErrorMessage } from "@/lib/speech-recognition-errors";
import {
  canStartPracticeLesson,
  filterStudentLessons,
} from "@/lib/student-lesson-filter";
import {
  canSpeakPracticeFeedback,
  getPracticeFeedback,
} from "@/lib/practice-feedback";
import { Zhuyin } from "./word-prompt";
import { FreePhoneticEditor } from "./free-phonetic-editor";
import { applyFreeCorrections, type FreeCorrections } from "@/lib/free-phonetic-corrections";
import { FreeZhuyin } from "./free-zhuyin";
import { plainSentence as plain } from "@/lib/sentence-text";
import { SentenceText, PracticeOption } from "./sentence-prompt";
import ActivityQuestion, { isActivityMode } from "./activity-question";
import { ReadAloudButton } from "./read-aloud-button";
import "./activity-practice.css";
import "./answer-layout.css";
import PracticeProgress, {
  PracticeDeviceCheck,
  lessonPracticeStatus,
  type PracticeOverview,
} from "./practice-progress";

import StudentQuickGuide from "./student-quick-guide";
import "./practice-progress.css";
const icons = {
  listening: Headphones,
  card: BookOpen,
  reading: Mic,
  sentence: FileText,
  shape: ScanText,
  category: Tags,
  ordering: ListOrdered,
  picture: ImageIcon,
  meaning: MessageSquare,
  relation: ArrowLeftRight,
};
const instructions = {
  listening: "聽音，選語詞。",
  card: "看注音，選語詞。",
  reading: "看語詞，唸出來。",
  sentence: "讀句子，選語詞。",
  shape: "看語詞，選字。",
  category: "選出語詞分類。",
  ordering: "排出正確句子。",
  picture: "看圖，選語詞。",
  meaning: "看解釋，選語詞。",
  relation: "找相近或相反的詞。",
};
const readingCorrect = (a: any) =>
  a.outcome === "matched" ||
  (a.outcome === "teacher" && a.rating !== "practice");
const normalize = (s: string) => s.replace(/[\s。，！？、.,!?「」『』]/g, "");
export default function LiteracyPractice({
  studentId,
  onLiveChange,
  api,
  preview = false,
  free = true,
  freeFont,
  freeSpeech,
  freeReadingZhuyin,
  freeQuestionZhuyin,
  freeBookId,
  freeCorrections,
  onFreeCorrection,
  freeCorrectionTarget,
  freeTeacherToolsTarget,
}: {
  studentId: string;
  onLiveChange: (v: boolean) => void;
  api: StudentApi;
  preview?: boolean;
  free?: boolean;
  freeFont?: import("@/lib/practice-settings").PracticeFont;
  freeSpeech?: import("@/lib/practice-speech").SpeechOptions;
  freeReadingZhuyin?: boolean;
  freeQuestionZhuyin?: boolean;
  freeBookId?: string;
  freeCorrections?: FreeCorrections;
  onFreeCorrection?: (key:string,value:string[]|null)=>boolean;
  freeCorrectionTarget?: HTMLElement | null;
  freeTeacherToolsTarget?: HTMLElement | null;
}) {
  const [orderRetry, setOrderRetry] = useState(false);
  const [relationType, setRelationType] = useState<"synonym" | "antonym" | null>(null);
  const [setup, setSetup] = useState<any>(null),
    [mode, setMode] = useState<PracticeMode>("listening"),
    [modeGroup, setModeGroup] = useState<PracticeModeGroup["id"]>("foundation"),
    [showMoreModes, setShowMoreModes] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [run, setRun] = useState<any>(null),
    [index, setIndex] = useState(0),
    [answers, setAnswers] = useState<
      { correct: boolean; word: string; outcome?: string; rating?: string }[]
    >([]),
    [selected, setSelected] = useState(""),
    // 「答錯再試一次」：第一次答錯的選項（第一次作答仍照常儲存、計分）
    [retryWrong, setRetryWrong] = useState(""),
    [feedback, setFeedback] = useState<boolean | null>(null),
    [ready, setReady] = useState(false),
    [done, setDone] = useState(false),
    [recording, setRecording] = useState(false),
    [transcript, setTranscript] = useState(""),
    [voiceMessage, setVoiceMessage] = useState("");
  const [overview, setOverview] = useState<PracticeOverview | null>(null),
    [overviewError, setOverviewError] = useState(""),
    [taskBusy, setTaskBusy] = useState(false);
  const [lessonSearch, setLessonSearch] = useState(""),
    [availableOnly, setAvailableOnly] = useState(false);
  const [finishAdvice, setFinishAdvice] = useState<{
      runId: string;
      questionIds: string[];
      reviewUpdated: number | null;
    } | null>(null),
    [finishAdviceBusy, setFinishAdviceBusy] = useState(false),
    [finishAdviceError, setFinishAdviceError] = useState("");
  const [checkpoint, setCheckpoint] = useState<PracticePending | null>(null),
    [checkpointError, setCheckpointError] = useState(""),
    [waitingForTeacher, setWaitingForTeacher] = useState(false),
    [manualBusy, setManualBusy] = useState(false);
  const [readingDraft, setReadingDraft] = useState<
    "matched" | "skipped" | null
  >(null);
  const [saveState, setSaveState] = useState<
      "idle" | "saving" | "saved" | "error"
    >("idle"),
    [saveError, setSaveError] = useState(""),
    [ending, setEnding] = useState(false);
  const retryRequest = useRef<{ id: string; sourceId: string } | null>(null),
    exitIntent = useRef<"pause" | "stop" | null>(null);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  const pendingAnswer = useRef<any>(null),
    batchAnswers = useRef<Record<number, any>>({}),
    savingAnswer = useRef(false),
    endingRef = useRef(false),
    exitRequested = useRef(false),
    startRequest = useRef<{
      id: string;
      lesson: number;
      mode: PracticeMode;
    } | null>(null);
  const epoch = useRef(0),
    request = useRef(0),
    lock = useRef(false),
    starting = useRef(false),
    nextLock = useRef(false),
    recognition = useRef<any>(null),
    audioTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    liveCallback = useRef(onLiveChange);
  liveCallback.current = onLiveChange;
  const rawQuestion = run?.questions[index];
  const q = free && rawQuestion ? applyFreeCorrections(freeBookId||'',run.mode,rawQuestion,freeCorrections||{}) : rawQuestion,
    settings = run?.settings || setup?.settings,
    deferredSave = !!run && run.mode !== "reading" && settings?.saveEachQuestion === false,
    choiceMode = !!run && run.mode !== "reading" && run.mode !== "ordering",
    // 字卡關閉對錯回饋時，不提供再試一次，避免間接透露答案對錯
    retryEnabled = choiceMode && settings?.retryAfterWrong === true && (run?.mode !== "card" || settings?.cardFeedback === true),
    tapToAnswer = choiceMode && settings?.tapToAnswer === true,
    visibleOptions: string[] = q?.options ? (retryWrong ? q.options.filter((option: string) => option !== retryWrong) : q.options) : [],
    practiceFontClass = `practice-font-${free ? freeFont || "system" : settings?.practiceFont || "system"}`,
    practiceAccessibilityClass = `${settings?.interfaceScale === "large" ? " practice-scale-large" : ""}${settings?.highContrast ? " practice-high-contrast" : ""}`,
    readingMethod = settings?.readingMethod || "either",
    speechEnabled = Boolean(
      settings &&
        (settings.sentenceRead ||
          settings.activityRead ||
          settings.cardReadAnswer ||
          settings.readingMethod !== "recognition"),
    ),
    supportLabels = [
      settings?.meaningLevel === "plain" ? "白話解釋" : "",
      settings?.voiceShowPinyin || settings?.sentenceShowPinyin ? "注音提示" : "",
      speechEnabled ? "可報讀" : "",
    ].filter(Boolean),
    manualWaiting =
      waitingForTeacher ||
      (run?.mode === "reading" && readingMethod === "teacher"),
    live =
      (!!run && !done) ||
      // 自由練習剛打開時載入題庫不算「練習中」，避免標題區先縮起再展開。
      (busy && (!free || !!setup)) ||
      taskBusy ||
      ending ||
      saveState === "saving" ||
      saveState === "error";
  const clearMedia = () => {
    epoch.current++;
    cancelSpeech();
    if (audioTimer.current) clearTimeout(audioTimer.current);
    audioTimer.current = null;
    if (recognition.current) {
      const r = recognition.current;
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      r.onstart = null;
      r.abort();
      recognition.current = null;
    }
    setRecording(false);
  };
  useEffect(() => {
    liveCallback.current(live);
  }, [live]);
  useEffect(() => {
    if (!run || done) return;
    const frame = requestAnimationFrame(() =>
      focusQuestion(questionTitle.current),
    );
    return () => cancelAnimationFrame(frame);
  }, [run?.id, index, done]);
  useEffect(
    () => () => {
      request.current++;
      clearMedia();
      liveCallback.current(false);
    },
    [],
  );
  useEffect(() => {
    if (done && run?.mode === "reading") void refreshReadingAdvice();
  }, [done, run?.id]);
  function refreshCheckpoint() {
    if (preview) {
      setCheckpoint(null);
      return;
    }
    const local = loadPracticePending(studentId);
    setCheckpoint(local.pending);
    setCheckpointError(local.ok ? "" : local.error || "本機暫存無法使用。");
  }
  async function refresh() {
    refreshCheckpoint();
    const n = ++request.current;
    setBusy(true);
    setError("");
    setOverviewError("");
    const results = await Promise.allSettled([
      api({ action: "practiceSetup" }),
      api({ action: "studentPracticeOverview" }),
    ]);
    if (n !== request.current) return;
    const [config, progress] = results;
    if (config.status === "fulfilled") {
      const d = config.value;
      if (d.studentId !== studentId) {
        setError("登入身分已變更，請回首頁重新登入。");
        setSetup(null);
        setOverview(null);
        setBusy(false);
        return;
      }
      setSetup(d);
      setMode((m) =>
        d.settings[m]
          ? m
          : SELECTABLE_PRACTICE_MODES.find((k) => d.settings[k]) || "listening",
      );
    } else setError(config.reason?.message || "無法載入練習設定。");
    if (progress.status === "fulfilled") {
      if (progress.value.studentId === studentId) setOverview(progress.value);
      else {
        setOverview(null);
        setOverviewError("登入身分已變更，請回首頁重新登入。");
      }
    } else {
      setOverview(null);
      setOverviewError("暫時無法載入上次進度，請按「更新設定」重試。");
    }
    setBusy(false);
  }
  useEffect(() => {
    clearMedia();
    pendingAnswer.current = null;
    batchAnswers.current = {};
    exitRequested.current = false;
    exitIntent.current = null;
    startRequest.current = null;
    retryRequest.current = null;
    setRun(null);
    setDone(false);
    setAnswers([]);
    setFinishAdvice(null);
    setFinishAdviceError("");
    setFinishAdviceBusy(false);
    setLessonSearch("");
    setAvailableOnly(false);
    setModeGroup("foundation");
    setShowMoreModes(false);
    setSetup(null);
    setOverview(null);
    setSaveState("idle");
    setSaveError("");
    lock.current = false;
    void refresh();
  }, [studentId, api]);
  function acceptRun(d: any) {
    if (d.studentId !== studentId)
      throw Error("登入身分已變更，請回首頁重新登入。");
    if (d.progress.status === "stopped")
      throw Error("這次練習已結束，請重新選擇課次或錯題重練。");
    pendingAnswer.current = null;
    batchAnswers.current = {};
    exitRequested.current = false;
    exitIntent.current = null;
    setCheckpointError("");
    if (d.id !== run?.id) setWaitingForTeacher(false);
    if (!preview) {
      const local = loadPracticePending(studentId);
      setCheckpoint(local.pending);
      if (local.pending && local.pending.payload.id === d.id) {
        const state = reconcilePracticePending(local.pending, d);
        if (state.status === "saved") {
          const cleared = clearPracticePending(
            studentId,
            local.pending.payload,
          );
          setCheckpoint(cleared.pending);
          if (!cleared.ok)
            setCheckpointError(cleared.error || "無法清除已儲存暫存。");
        } else if (state.status === "pending")
          pendingAnswer.current = local.pending.payload;
        else
          throw Error(
            state.reason || "暫存與伺服器進度不同，請保留原紀錄並回首頁確認。",
          );
      }
    }
    setIndex(Math.min(d.progress.answered, d.questions.length - 1));
    setAnswers(
      d.savedAnswers.map((a: any) => ({
        word: a.word,
        correct: d.mode === "reading" ? readingCorrect(a) : a.correct,
        outcome: a.outcome,
        rating: a.rating,
      })),
    );
    setDone(d.progress.status === "completed");
    setSaveState(d.progress.status === "completed" ? "saved" : "idle");
    setSaveError("");
    setFinishAdvice(null);
    setFinishAdviceError("");
    setFinishAdviceBusy(false);
    setRun(d);
  }
  async function openSavedRun(sourceId: string, kind: "resume" | "retry") {
    if (
      checkpoint &&
      !preview &&
      (kind === "retry" || checkpoint.payload.id !== sourceId)
    ) {
      setError("請先恢復待儲存的原練習，或明確放棄暫存，再開啟其他練習。");
      return;
    }
    if (busy || taskBusy || starting.current) return;
    starting.current = true;
    const n = ++request.current;
    setBusy(true);
    setError("");
    clearMedia();
    try {
      let body: any = {
        action: "resumePractice",
        id: sourceId,
        reconcile: true,
      };
      if (kind === "retry") {
        if (!retryRequest.current || retryRequest.current.sourceId !== sourceId)
          retryRequest.current = { id: crypto.randomUUID(), sourceId };
        body = { action: "retryPractice", ...retryRequest.current };
      }
      const d = await api(body);
      if (n !== request.current) return;
      acceptRun(d);
      retryRequest.current = null;
    } catch (e) {
      if (n === request.current) {
        setError((e as Error).message);
        if ([400, 401, 403, 404, 409].includes((e as any).status))
          retryRequest.current = null;
      }
    } finally {
      starting.current = false;
      if (n === request.current) setBusy(false);
    }
  }
  function startTask(packet: any) {
    if (starting.current || (run && !done)) return;
    clearMedia();
    try {
      acceptRun(packet);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function speak(text: string, after?: () => void) {
    const generation = epoch.current;
    setVoiceMessage("");
    let settled = false;
    const complete = () => {
      if (settled || generation !== epoch.current) return;
      settled = true;
      if (audioTimer.current) clearTimeout(audioTimer.current);
      audioTimer.current = null;
      after?.();
    };
    if (after)
      audioTimer.current = setTimeout(() => {
        if (generation === epoch.current && !settled) {
          setVoiceMessage("若未聽到報讀，可以重聽或繼續下一題。");
          complete();
        }
      }, 15000);
    speakText(text, free ? { ...settings, ...freeSpeech } : settings, (status) => {
      if (generation !== epoch.current) return;
      if (status === "error") {
        setVoiceMessage("目前無法報讀，請檢查裝置語音或重試。");
        complete();
      }
      if (status === "cancelled") {
        setVoiceMessage("已停止報讀，可以重聽或繼續下一題。");
        complete();
      }
      if (status === "done") complete();
    });
  }
  useEffect(() => {
    if (!q || done) return;
    const generation = epoch.current;
    lock.current = false;
    nextLock.current = false;
    setSelected("");
    setRetryWrong("");
    setOrderRetry(false);
    setFeedback(null);
    setReady(false);
    setTranscript("");
    setReadingDraft(null);
    setVoiceMessage("");
    setSaveState("idle");
    setSaveError("");
    const retained = pendingAnswer.current as PracticePendingPayload | null;
    if (retained && retained.id === run.id && retained.index === index) {
      const chosen =
        retained.answer ??
        (retained.order ? retained.order.map((i) => q.tokens[i]).join("") : "");
      const correct =
        run.mode === "reading"
          ? retained.outcome === "matched"
          : run.mode === "ordering"
            ? (q.acceptedAnswers || [q.answer ?? q.word]).includes(chosen)
            : chosen === (q.answer ?? q.word);
      lock.current = true;
      setSelected(chosen);
      setFeedback(correct);
      setReady(true);
      setAnswers((previous) =>
        previous.length === index
          ? [...previous, { word: q.word, correct, outcome: retained.outcome }]
          : previous,
      );
      setSaveState("error");
      setSaveError(
        "已恢復這題確認過的原答案，請按「重新儲存」完成；不會改成其他選項。",
      );
      return () => clearMedia();
    }
    const timer = setTimeout(() => {
      if (generation !== epoch.current) return;
      if (run.mode === "listening") speak(q.speechText || q.word);
      else if (
        run.mode === "sentence" &&
        sentenceAutoSpeechEnabled(run.settings)
      )
        speak((q.sentenceSpeech || plain(q.sentence)).replace("[  ]", "空格"));
    }, 200);
    return () => {
      clearTimeout(timer);
      clearMedia();
    };
  }, [run, index, done]);
  async function start(lesson: number) {
    if (checkpoint && !preview) {
      setError("還有一題待確認儲存，請先恢復原練習，或明確放棄暫存。");
      return;
    }
    if (busy || taskBusy || starting.current) return;
    starting.current = true;
    const n = ++request.current;
    setBusy(true);
    setError("");
    clearMedia();
    if (
      !startRequest.current ||
      startRequest.current.lesson !== lesson ||
      startRequest.current.mode !== mode
    )
      startRequest.current = { id: crypto.randomUUID(), lesson, mode };
    try {
      const d = await api({ action: "startPractice", ...startRequest.current, ...(free && mode === "relation" ? { relationType } : {}) });
      if (n !== request.current) return;
      acceptRun(d);
      startRequest.current = null;
    } catch (e) {
      if (n === request.current) {
        setError((e as Error).message);
        if ([400, 401, 403, 404, 409].includes((e as any).status))
          startRequest.current = null;
        try {
          const current = await api({ action: "practiceSetup" });
          if (n === request.current && current.studentId === studentId)
            setSetup(current);
        } catch {}
      }
    } finally {
      starting.current = false;
      if (n === request.current) setBusy(false);
    }
  }
  async function savePending() {
    if (savingAnswer.current) return false;
    const pending = pendingAnswer.current;
    if (!pending) return true;
    const n = request.current;
    savingAnswer.current = true;
    setSaveState("saving");
    setSaveError("");
    try {
      await api({ action: "savePracticeAnswer", ...pending });
      if (n !== request.current) return false;
      if (pendingAnswer.current === pending) pendingAnswer.current = null;
      if (!preview) {
        const cleared = clearPracticePending(studentId, pending);
        setCheckpoint(cleared.pending);
        if (!cleared.ok)
          setCheckpointError(
            cleared.error || "本題已儲存，但本機暫存尚未清除。",
          );
      }
      setSaveState("saved");
      return true;
    } catch (e) {
      if (n === request.current) {
        setSaveState("error");
        setSaveError((e as Error).message);
      }
      return false;
    } finally {
      savingAnswer.current = false;
    }
  }
  async function saveBatchAnswers() {
    if (!run || !deferredSave) return true;
    if (savingAnswer.current) return false;
    const payloads = run.questions.map((_: any, questionIndex: number) =>
      batchAnswers.current[questionIndex],
    );
    if (payloads.some((payload: any) => !payload)) {
      setSaveState("error");
      setSaveError("還有題目尚未完成，請回到題目逐題確認後再儲存。");
      return false;
    }
    const n = request.current;
    savingAnswer.current = true;
    setSaveState("saving");
    setSaveError("");
    try {
      await api({ action: "savePracticeAnswers", id: run.id, answers: payloads });
      if (n !== request.current) return false;
      batchAnswers.current = {};
      setSaveState("saved");
      return true;
    } catch (e) {
      if (n === request.current) {
        setSaveState("error");
        setSaveError((e as Error).message);
      }
      return false;
    } finally {
      savingAnswer.current = false;
    }
  }
  function queueAnswer(answer: {
    answer?: string;
    outcome?: "matched" | "skipped";
    order?: number[];
  }) {
    const payload = { id: run.id, index, questionId: q.id, ...answer };
    if (deferredSave) {
      batchAnswers.current[index] = payload;
      setSaveState("saved");
      return;
    }
    if (!preview) {
      const retained = savePracticePending(studentId, payload);
      setCheckpoint(retained.pending);
      setCheckpointError(
        retained.ok ? "" : retained.error || "本機暫存無法使用，請勿重新整理。",
      );
      if (!retained.ok && retained.pending) {
        setSaveState("error");
        setSaveError("請先恢復前一次待儲存練習。");
        return;
      }
      pendingAnswer.current = retained.pending?.payload || payload;
    } else pendingAnswer.current = payload;
    void savePending();
  }
  function home() {
    request.current++;
    clearMedia();
    pendingAnswer.current = null;
    exitRequested.current = false;
    exitIntent.current = null;
    startRequest.current = null;
    retryRequest.current = null;
    setRun(null);
    setDone(false);
    setAnswers([]);
    setFinishAdvice(null);
    setFinishAdviceError("");
    setFinishAdviceBusy(false);
    setWaitingForTeacher(false);
    setTranscript("");
    setReadingDraft(null);
    setVoiceMessage("");
    setError("");
    setSaveState("idle");
    setSaveError("");
    lock.current = false;
    void refresh();
  }
  async function leaveRun(intent: "pause" | "stop", retry = false) {
    if (endingRef.current || savingAnswer.current) return;
    if (done) {
      home();
      return;
    }
    const confirmation =
      intent === "pause"
        ? preview
          ? free
            ? "暫停並回到自由練習？這次作答只留在目前頁面。"
            : "暫停並回到試作首頁？本次教師預覽關閉後，試作進度就會清除。"
          : deferredSave
            ? "暫停並回首頁？此設定只在完成最後一題時儲存；本次尚未完成的答案不會寫入紀錄。"
            : "暫停並回首頁？下次可以接著練習；尚未確認的選答不會記錄。"
        : preview
          ? free
            ? "確定結束本次自由練習？目前頁面的作答會清除。"
            : "確定結束本次試作？不會留下學生紀錄。"
          : deferredSave
            ? "確定結束本次練習？此設定只在完成最後一題時儲存；中途結束不會寫入未完成答案。"
            : "確定結束本次練習？已儲存的進度會保留，尚未確認的選答不會記錄。";
    if (!retry && !window.confirm(confirmation)) return;
    endingRef.current = true;
    exitRequested.current = true;
    exitIntent.current = intent;
    setEnding(true);
    clearMedia();
    if (feedback !== null) setReady(true);
    try {
      if (!(await savePending())) return;
      if (intent === "stop") {
        setSaveState("saving");
        setSaveError("");
        await api({ action: "stopPractice", id: run.id });
      }
      home();
    } catch (e) {
      setSaveState("error");
      setSaveError((e as Error).message);
    } finally {
      endingRef.current = false;
      setEnding(false);
    }
  }
  function endRun(retry = false) {
    return leaveRun("stop", retry);
  }
  function leaveWithoutSaving() {
    const retained = !preview && loadPracticePending(studentId).pending;
    if (
      !window.confirm(
        preview
          ? free
            ? "確定離開本次自由練習？"
            : "確定離開本次試作？"
          : retained
            ? "已確認的答案會保留在這個分頁，回首頁後可恢復並重新儲存。確定離開？"
            : "此裝置無法保留暫存，離開後可能失去未儲存答案。確定離開？",
      )
    )
      return;
    home();
  }
  function discardCheckpoint() {
    if (
      !checkpoint ||
      !window.confirm(
        "確定放棄這個分頁暫存的答案？已儲存的伺服器紀錄不會刪除。",
      )
    )
      return;
    const result = clearPracticePending(studentId, checkpoint.payload);
    setCheckpoint(result.pending);
    setCheckpointError(result.ok ? "" : result.error || "無法清除暫存。");
    setError("");
  }
  async function refreshManual() {
    if (manualBusy || savingAnswer.current) return;
    const n = request.current;
    setManualBusy(true);
    setVoiceMessage("");
    try {
      const d = await api({
        action: "resumePractice",
        id: run.id,
        reconcile: true,
      });
      if (n !== request.current) return;
      const unchanged = d.progress.answered === index;
      acceptRun(d);
      setWaitingForTeacher(unchanged);
      setVoiceMessage(
        unchanged
          ? "待老師聽讀確認；這題還沒有記為答錯或跳過。"
          : "老師已確認，可以繼續下一個語詞。",
      );
    } catch (e) {
      if (n === request.current) setVoiceMessage((e as Error).message);
    } finally {
      setManualBusy(false);
    }
  }
  function askTeacher() {
    if (ready || ending || exitRequested.current) return;
    clearMedia();
    setReadingDraft(null);
    setTranscript("");
    setWaitingForTeacher(true);
    setVoiceMessage(
      preview
        ? "教師試作可模擬聽讀結果，不會寫入學生紀錄。"
        : "待老師聽讀確認。請老師在後台「日常練習紀錄 → 教師評註」確認目前語詞，再按更新。",
    );
  }
  async function previewManual(rating: string) {
    if (!preview || manualBusy) return;
    setManualBusy(true);
    try {
      const d = await api({
        action: "previewManualReading",
        id: run.id,
        index,
        questionId: q.id,
        rating,
      });
      acceptRun(d);
      setWaitingForTeacher(false);
    } catch (e) {
      setVoiceMessage((e as Error).message);
    } finally {
      setManualBusy(false);
    }
  }
  // Choosing is a reversible draft. Only the separate confirmation can grade or persist it.
  function choose(word: string) {
    if (
      !q ||
      lock.current ||
      endingRef.current ||
      exitRequested.current ||
      !q.options?.includes(word)
    )
      return;
    if (word === retryWrong) return;
    setSelected(word);
    // 「點選即作答」：點一下就確認，不必再按「確定答案」
    if (tapToAnswer) confirmChoice(word);
  }
  function confirmChoice(value?: string) {
    const choice = typeof value === "string" ? value : selected;
    if (
      !q ||
      lock.current ||
      endingRef.current ||
      exitRequested.current ||
      run.mode === "reading" ||
      run.mode === "ordering" ||
      !choice ||
      !q.options?.includes(choice) ||
      choice === retryWrong
    )
      return;
    lock.current = true;
    clearMedia();
    const correct = choice === (q.answer ?? q.word);
    if (retryWrong) {
      // 第二次作答：只給回饋，不再寫入紀錄（紀錄保留第一次作答）
      setSelected(choice);
      setFeedback(correct);
      if (run.mode === "card" && settings.cardReadAnswer)
        speak(q.speechText || q.word, () => setReady(true));
      else setReady(true);
      return;
    }
    setAnswers((a) => [...a, { correct, word: q.word }]);
    queueAnswer({ answer: choice });
    if (!correct && retryEnabled) {
      setRetryWrong(choice);
      setSelected("");
      lock.current = false;
      return;
    }
    setSelected(choice);
    setFeedback(correct);
    if (run.mode === "card" && settings.cardReadAnswer)
      speak(q.speechText || q.word, () => setReady(true));
    else setReady(true);
  }
  function handleGameKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (
      !run ||
      !q ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const target = event.target as HTMLElement;
    if (target.closest("input,textarea,select,[contenteditable='true'],.free-phonetic-editor")) return;
    if (/^[1-4]$/.test(event.key) && run.mode !== "reading" && run.mode !== "ordering" && feedback === null) {
      const option = visibleOptions[Number(event.key) - 1];
      if (option) {
        event.preventDefault();
        choose(option);
      }
      return;
    }
    if (
      event.key !== "Enter" ||
      target.closest("button,input,textarea,select,a,[contenteditable='true']")
    )
      return;
    if (
      feedback === null &&
      selected &&
      run.mode !== "reading" &&
      run.mode !== "ordering"
    ) {
      event.preventDefault();
      confirmChoice();
    } else if (ready) {
      event.preventDefault();
      void next();
    }
  }
  function confirmOrder(order: number[]) {
    if (
      !q ||
      run.mode !== "ordering" ||
      lock.current ||
      endingRef.current ||
      exitRequested.current
    )
      return;
    const tokens = q.tokens as string[];
    if (
      !Array.isArray(tokens) ||
      order.length !== tokens.length ||
      new Set(order).size !== tokens.length ||
      order.some((i) => !Number.isInteger(i) || i < 0 || i >= tokens.length)
    )
      return;
    lock.current = true;
    clearMedia();
    const answer = order.map((i) => tokens[i]).join(""),
      correct = (
        q.acceptedAnswers?.length ? q.acceptedAnswers : [q.answer ?? q.word]
      ).includes(answer);
    if (free && orderRetry) {
      if (correct) { setFeedback(true); setReady(true); }
      else { lock.current = false; }
      return;
    }
    setSelected(answer);
    setFeedback(correct);
    setAnswers((a) => [...a, { correct, word: q.word }]);
    queueAnswer({ order });
    if (free && !correct) {
      setFeedback(null);
      setOrderRetry(true);
      lock.current = false;
      return;
    }
    setReady(true);
  }
  async function next() {
    if (!ready || saveState !== "saved" || ending || nextLock.current) return;
    nextLock.current = true;
    clearMedia();
    if (index + 1 >= run.questions.length) {
      if (deferredSave && !(await saveBatchAnswers())) {
        nextLock.current = false;
        return;
      }
      setDone(true);
    } else setIndex((i) => i + 1);
  }
  function startRecording() {
    if (readingMethod === "teacher" || manualWaiting) return;
    if (
      !q ||
      lock.current ||
      recording ||
      recognition.current ||
      endingRef.current ||
      exitRequested.current
    )
      return;
    const Recognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      if (readingMethod !== "recognition") askTeacher();
      else
        setVoiceMessage(recognitionErrorMessage("unsupported", readingMethod));
      return;
    }
    clearMedia();
    setTranscript("");
    setReadingDraft(null);
    setFeedback(null);
    setVoiceMessage("");
    const generation = epoch.current;
    try {
      const r = new Recognition();
      recognition.current = r;
      r.lang = "zh-TW";
      r.interimResults = false;
      r.maxAlternatives = 3;
      r.onstart = () => {
        if (generation === epoch.current) setRecording(true);
      };
      r.onresult = (event: any) => {
        if (
          generation !== epoch.current ||
          lock.current ||
          endingRef.current ||
          exitRequested.current
        )
          return;
        const choices = Array.from(event.results[0] as any).map((x: any) =>
          String(x.transcript),
        );
        const matched = choices.find((t) => normalize(t) === normalize(q.word));
        setTranscript(matched || choices[0] || "");
        setReadingDraft(matched ? "matched" : null);
        clearMedia();
        setVoiceMessage(
          matched
            ? "請檢查辨識文字，需要時可以重新朗讀；按「確認這次朗讀」才會記錄。"
            : "請檢查辨識文字，可以重新朗讀，或先選擇跳過。",
        );
      };
      r.onerror = (event: any) => {
        if (
          generation !== epoch.current ||
          lock.current ||
          endingRef.current ||
          exitRequested.current
        )
          return;
        clearMedia();
        setVoiceMessage(recognitionErrorMessage(event.error, readingMethod));
      };
      r.onend = () => {
        if (generation === epoch.current) {
          setRecording(false);
          recognition.current = null;
        }
      };
      r.start();
    } catch (error) {
      if (
        generation !== epoch.current ||
        lock.current ||
        endingRef.current ||
        exitRequested.current
      )
        return;
      clearMedia();
      setVoiceMessage(
        recognitionErrorMessage((error as Error)?.name, readingMethod),
      );
    }
  }
  function skipReading() {
    if (readingMethod === "teacher" || manualWaiting) return;
    if (!q || lock.current || endingRef.current || exitRequested.current)
      return;
    clearMedia();
    setReadingDraft("skipped");
    setVoiceMessage("已選擇跳過。按「確認跳過」才會記錄，也可以改為重新朗讀。");
  }
  function confirmReading() {
    if (readingMethod === "teacher" || manualWaiting) return;
    if (
      !q ||
      run.mode !== "reading" ||
      lock.current ||
      recording ||
      recognition.current ||
      endingRef.current ||
      exitRequested.current ||
      !readingDraft
    )
      return;
    if (
      readingDraft === "matched" &&
      normalize(transcript) !== normalize(q.word)
    )
      return;
    lock.current = true;
    clearMedia();
    const correct = readingDraft === "matched";
    setAnswers((a) => [...a, { correct, word: q.word, outcome: readingDraft }]);
    queueAnswer({ outcome: readingDraft });
    setFeedback(correct);
    setReady(true);
    setVoiceMessage(correct ? "" : "這個語詞可以再多練習。");
  }
  async function refreshReadingAdvice() {
    if (!run || run.mode !== "reading" || !done) return;
    const n = ++request.current,
      sourceId = run.id;
    setFinishAdviceBusy(true);
    setFinishAdviceError("");
    try {
      const data = await api({
        action: "resumePractice",
        id: sourceId,
        reconcile: true,
      });
      if (n !== request.current) return;
      if (data.studentId !== studentId || data.id !== sourceId)
        throw Error("登入身分或練習內容已變更，請回首頁確認。");
      const answeredIds = new Set(
        (data.savedAnswers || []).map((answer: any) => answer.questionId),
      );
      if (
        !Array.isArray(data.retryQuestionIds) ||
        data.retryQuestionIds.some(
          (id: unknown) => typeof id !== "string" || !answeredIds.has(id),
        )
      )
        throw Error("暫時無法確認最新重練建議，請重新更新。");
      setFinishAdvice({
        runId: sourceId,
        questionIds: [...new Set<string>(data.retryQuestionIds)],
        reviewUpdated: data.reviewUpdated ?? null,
      });
    } catch (error) {
      if (n === request.current) setFinishAdviceError((error as Error).message);
    } finally {
      if (n === request.current) setFinishAdviceBusy(false);
    }
  }
  function readFeedback() {
    if (
      !q ||
      feedback === null ||
      endingRef.current ||
      exitRequested.current ||
      recording ||
      recognition.current ||
      (run.mode === "card" && !ready) ||
      !canSpeakPracticeFeedback(run.mode, settings)
    )
      return;
    const content = getPracticeFeedback(
      run.mode,
      q,
      feedback,
      run.mode !== "card" || settings.cardFeedback === true,
    );
    if (!content.speechText) return;
    clearMedia();
    speak(content.speechText);
  }
  if (done) {
    const reading = run.mode === "reading",
      adviceReady =
        !reading ||
        (finishAdvice?.runId === run.id &&
          !finishAdviceBusy &&
          !finishAdviceError),
      retryQuestions = reading
        ? adviceReady
          ? run.questions.filter((question: any) =>
              finishAdvice!.questionIds.includes(question.id),
            )
          : []
        : answers.filter((answer) => !answer.correct),
      retryWords = reading
        ? retryQuestions.map((question: any) => question.word)
        : retryQuestions.map((answer: any) => answer.word);
    return (
      <section className={`card literacy-finish${practiceAccessibilityClass}`}>
        <CheckCircle2 size={48} />
        <h2>{practiceLabels[run.mode as PracticeMode]}完成</h2>
        <p>
          {settings?.hideScore === true
            ? `完成 ${answers.length} 題，做得很好！`
            : reading
            ? `已完成朗讀 ${answers.length}／${run.questions.length} 詞；辨識相符 ${answers.filter((a) => a.outcome === "matched").length} 詞、教師聽讀 ${answers.filter((a) => a.outcome === "teacher").length} 詞`
            : `答對 ${answers.filter((a) => a.correct).length}／${run.questions.length} 題`}
        </p>
        {settings?.rewardStickers === true && answers.length > 0 && (
          <div className="practice-finish-stickers" role="status">
            <div aria-hidden="true">
              {answers.slice(0, 15).map((_, i) => (
                <Star key={i} />
              ))}
            </div>
            <p>這次得到 {answers.length} 張貼紙！</p>
          </div>
        )}
        <p className="post-save" role="status">
          {free
            ? "自由練習完成・不會傳送給老師。"
            : preview
              ? "教師試作完成・未寫入學生紀錄。"
            : "已儲存，老師可以查看。"}
        </p>
        <p className="muted">練習紀錄不列入識字前後測成績。</p>
        {reading && (
          <div className="practice-finish-advice">
            <Button
              variant="outline"
              disabled={busy || finishAdviceBusy}
              onClick={() => void refreshReadingAdvice()}
            >
              <RefreshCw />
              {finishAdviceBusy ? "正在更新重練建議…" : "更新重練建議"}
            </Button>
            <p className="muted" role="status">
              {finishAdviceBusy
                ? free
                  ? "正在整理這次自由練習的重練建議。"
                  : "正在確認老師最新的聽讀評註。"
                : finishAdviceError
                  ? "尚未取得最新重練建議，請按更新重試。"
                  : adviceReady
                    ? retryQuestions.length
                      ? free
                        ? "下面是這次練習中可以再練的語詞。"
                        : "以下依老師最新評註與尚未評註的跳過語詞整理。"
                      : "目前沒有需要重練的已作答語詞。"
                    : "正在確認重練建議。"}
            </p>
            {finishAdviceError && (
              <p className="error" role="alert">
                {finishAdviceError}
              </p>
            )}
          </div>
        )}
        {retryQuestions.length > 0 && (
          <p>可以再練習：{retryWords.join("、")}</p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="practice-finish-actions">
          {retryQuestions.length > 0 && (
            <Button
              disabled={busy || finishAdviceBusy}
              onClick={() => void openSavedRun(run.id, "retry")}
            >
              <RotateCcw aria-hidden="true" />
              再練這 {retryQuestions.length} 題
            </Button>
          )}
          <Button variant="outline" disabled={busy} onClick={home}>
            <Home />
            回首頁
          </Button>
        </div>
        {retryQuestions.length > 0 && (
          <p className="muted">重練另存一筆，保留這次的作答結果。</p>
        )}
        {busy && <p role="status">正在準備重練內容…</p>}
      </section>
    );
  }

  if (run && q) {
    const showFeedback = run.mode !== "card" || settings.cardFeedback === true,
      answerShown = feedback !== null && showFeedback,
      feedbackContent =
        feedback === null
          ? null
          : getPracticeFeedback(run.mode, q, feedback, showFeedback);
    return (
      <section
        className={`card literacy-game ${practiceFontClass}${practiceAccessibilityClass}`}
        onKeyDown={handleGameKeyDown}
        aria-describedby="practice-keyboard-help"
      >
        <header className="row spread">
          <div>
            <b>{practiceLabels[run.mode as PracticeMode]}</b>
            <p>
              第 {run.lesson.number} 課 {run.lesson.title}
            </p>
          </div>
          <div className="practice-game-actions">
            <Button
              variant="outline"
              disabled={ending || saveState === "saving"}
              onClick={() => void leaveRun("pause")}
            >
              <Pause aria-hidden="true" />
              暫停，稍後繼續
            </Button>
            <Button
              variant="outline"
              aria-label="結束練習並回首頁"
              disabled={ending || saveState === "saving"}
              onClick={() => void endRun()}
            >
              <Home />
              結束練習
            </Button>
          </div>
        </header>
        <div className="row spread">
          <span>
            第 {index + 1}／{run.questions.length} 題
          </span>
          <span className="practice-answer-count">
            已作答 {answers.length} 題
          </span>
          {settings.rewardStickers === true && answers.length > 0 && (
            <span className="practice-sticker-strip" aria-label={`已得到 ${answers.length} 張貼紙`}>
              {answers.slice(-10).map((_, i) => (
                <Star key={i} aria-hidden="true" />
              ))}
              {answers.length > 10 && <b aria-hidden="true">×{answers.length}</b>}
            </span>
          )}
        </div>
        <Progress
          value={(answers.length / run.questions.length) * 100}
          aria-label="練習作答進度"
          aria-valuetext={`已作答 ${answers.length}／${run.questions.length} 題`}
        />
        <h2 className="practice-instruction" ref={questionTitle} tabIndex={-1}>
          <span className="sr-only">第 {index + 1} 題。</span>
          {run.mode === "shape" && !q.prompt?.includes("□")
            ? "看清楚上面的字，選出相同的字。"
            : instructions[run.mode as PracticeMode]}
        </h2>
        {free && onFreeCorrection && freeCorrectionTarget && createPortal(<FreePhoneticEditor key={`${freeBookId}:${run.mode}:${q.id}`} book={freeBookId||''} mode={run.mode} question={rawQuestion} corrections={freeCorrections||{}} onChange={onFreeCorrection}/>, freeCorrectionTarget)}
        <p id="practice-keyboard-help" className="sr-only">
          {run.mode !== "reading" && run.mode !== "ordering"
            ? "鍵盤操作：按 1～4 選擇對應答案；焦點在題目時按 Enter 確認答案或進入下一題。也可以使用 Tab 操作按鈕。"
            : "鍵盤操作：使用 Tab 移動焦點；完成作答後可按 Enter 進入下一題。"}
        </p>
        {run.mode === "meaning" && (
          <p className="practice-meaning-level-hint muted" role="status">
            目前解釋：{settings.meaningLevel === "plain" ? "白話解釋" : "一般解釋"}
          </p>
        )}
        {isActivityMode(run.mode) ? (
          <>
          {free && orderRetry && <p role="status" className="practice-retry-hint">再試一次，可以重新排列。</p>}
          <ActivityQuestion
            key={run.id + "|" + q.id}
            mode={run.mode}
            question={retryWrong ? { ...q, options: visibleOptions } : q}
            initialOrder={pendingAnswer.current?.order}
            disabled={feedback !== null || ending || exitRequested.current}
            selected={selected}
            feedback={feedback}
            audioEnabled={settings.activityRead !== false}
            free={free}
            showZhuyin={free ? !!freeQuestionZhuyin : settings[run.mode + "ShowPinyin"] === true}
            onChoose={choose}
            onOrder={confirmOrder}
            onSpeak={(text) => {
              if (!lock.current && !endingRef.current && !exitRequested.current)
                speak(text);
            }}
          />
          </>
        ) : (
          <>
            <div className="literacy-prompt">
              {run.mode === "listening" ? (
                <ReadAloudButton
                  label="報讀語詞"
                  speechText={q.speechText || q.word}
                  onClick={() => {
                    if (
                      !lock.current &&
                      !endingRef.current &&
                      !exitRequested.current
                    )
                      speak(q.speechText || q.word);
                  }}
                  disabled={lock.current || ending || exitRequested.current}
                />
              ) : run.mode === "card" ? (
                <div
                  className="word-phonetic-card"
                  aria-label={q.phonetics.join(" ")}
                >
                  {q.phonetics.map((p: string, i: number) => (
                    <FreeZhuyin key={i} value={p} />
                  ))}
                </div>
              ) : run.mode === "reading" ? (
                <div className="reading-word">
                  {[...q.word].map((c: string, i: number) => (
                    <span key={i} className="reading-token">
                      <b>{c}</b>
                      {(free ? freeReadingZhuyin : settings.voiceShowPinyin) && (
                        <FreeZhuyin value={q.phonetics[i]} />
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="sentence-prompt">
                  <SentenceText
                    sentence={q.sentence}
                    tokens={q.sentenceTokens}
                    showZhuyin={free ? !!freeQuestionZhuyin : !!settings.sentenceShowPinyin}
                  />
                  {settings.sentenceRead && (
                    <ReadAloudButton
                      label="報讀句子"
                      speechText={(
                        q.sentenceSpeech || plain(q.sentence)
                      ).replace("[  ]", "空格")}
                      disabled={
                        feedback !== null || ending || exitRequested.current
                      }
                      onClick={() => {
                        if (
                          !lock.current &&
                          !endingRef.current &&
                          !exitRequested.current
                        )
                          speak(
                            (q.sentenceSpeech || plain(q.sentence)).replace(
                              "[  ]",
                              "空格",
                            ),
                          );
                      }}
                    />
                  )}
                </div>
              )}
            </div>
            {run.mode === "reading" ? (
              <div className="reading-controls">
                {!manualWaiting && readingMethod !== "teacher" && (
                  <>
                    <Button
                      className="record-word"
                      disabled={ready || ending || exitRequested.current}
                      onClick={() =>
                        recording ? clearMedia() : startRecording()
                      }
                    >
                      <Mic />
                      {recording
                        ? "停止聆聽"
                        : transcript || readingDraft
                          ? "重新朗讀"
                          : "開始朗讀"}
                    </Button>
                    {transcript && <p>辨識到：{transcript}</p>}
                    <p className="muted">
                      語音辨識供練習參考；先檢查文字，再確認記錄。
                    </p>
                    {!ready && (
                      <>
                        <Button
                          variant="outline"
                          disabled={ending || exitRequested.current}
                          aria-pressed={readingDraft === "skipped"}
                          onClick={skipReading}
                        >
                          先跳過這個語詞
                        </Button>
                        {readingDraft && (
                          <Button
                            size="lg"
                            disabled={
                              recording || ending || exitRequested.current
                            }
                            onClick={confirmReading}
                          >
                            {readingDraft === "skipped"
                              ? "確認跳過"
                              : "確認這次朗讀"}
                          </Button>
                        )}
                      </>
                    )}
                  </>
                )}
                {!ready &&
                  readingMethod !== "recognition" &&
                  !manualWaiting && (
                    <Button
                      variant="outline"
                      disabled={ending || exitRequested.current}
                      onClick={askTeacher}
                    >
                      <UserRoundCheck />
                      請老師聽讀
                    </Button>
                  )}
                {!ready && manualWaiting && (
                  <div className="manual-reading-wait">
                    <p role="status">
                      <b>待老師聽讀確認</b>
                    </p>
                    <p>
                      這題尚未記為答錯或跳過。請老師在後台開啟本次「教師評註」並確認目前語詞。
                    </p>
                    {preview ? (
                      <div className="row wrap">
                        {(["independent", "prompted", "practice"] as const).map(
                          (rating, i) => (
                            <Button
                              key={rating}
                              disabled={manualBusy}
                              onClick={() => void previewManual(rating)}
                            >
                              {
                                [
                                  "試作：自行讀出",
                                  "試作：提示後讀出",
                                  "試作：仍需練習",
                                ][i]
                              }
                            </Button>
                          ),
                        )}
                      </div>
                    ) : (
                      <Button
                        disabled={manualBusy || ending}
                        onClick={() => void refreshManual()}
                      >
                        <RefreshCw />
                        {manualBusy ? "正在更新…" : "更新老師確認結果"}
                      </Button>
                    )}
                    {readingMethod === "either" && (
                      <Button
                        variant="outline"
                        disabled={manualBusy || ending}
                        onClick={() => {
                          setWaitingForTeacher(false);
                          setVoiceMessage("");
                        }}
                      >
                        改用語音辨識
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="word-choices"
                role="group"
                aria-label="選擇語詞答案"
              >
                {visibleOptions.map((word: string, optionIndex: number) => (
                  <div className="practice-choice" key={word}>
                    <button
                      type="button"
                      aria-label={`選項 ${optionIndex + 1}：${word}`}
                      disabled={
                        feedback !== null || ending || exitRequested.current
                      }
                      aria-pressed={selected === word}
                      onClick={() => choose(word)}
                      className={
                        "practice-choice-answer " +
                        (selected === word ? "selected " : "") +
                        (answerShown && word === q.word ? "correct " : "") +
                        (answerShown && selected === word && feedback === false
                          ? "incorrect"
                          : "")
                      }
                    >
                      <span className="practice-choice-key" aria-hidden="true">
                        {optionIndex + 1}
                      </span>
                      <PracticeOption
                        word={word}
                        phonetics={q.optionPhonetics?.[word]}
                        showZhuyin={
                          free ? run.mode !== "card" && !!freeQuestionZhuyin : run.mode === "sentence" && !!settings.sentenceShowPinyin
                        }
                      />
                      {answerShown && word === q.word && (
                        <CheckCircle2 aria-label="正確" />
                      )}
                      {answerShown && selected === word && !feedback && (
                        <XCircle aria-label="錯誤" />
                      )}
                    </button>
                    {run.mode === "sentence" && settings.sentenceRead && (
                      <ReadAloudButton
                        label={`報讀語詞：${word}`}
                        speechText={q.optionSpeechTexts?.[word] || word}
                        className="practice-option-speech"
                        disabled={
                          feedback !== null || ending || exitRequested.current
                        }
                        onClick={() => {
                          if (
                            !lock.current &&
                            !endingRef.current &&
                            !exitRequested.current
                          )
                            speak(q.optionSpeechTexts?.[word] || word);
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {retryWrong && feedback === null && (
          <p className="practice-retry-hint" role="status" aria-live="polite">
            再想一想！換一個答案試試看。
          </p>
        )}
        {run.mode !== "reading" &&
          run.mode !== "ordering" &&
          feedback === null &&
          tapToAnswer && (
            <p className="practice-tap-hint">點一下答案就會送出。</p>
          )}
        {run.mode !== "reading" &&
          run.mode !== "ordering" &&
          feedback === null &&
          !tapToAnswer && (
            <div className="practice-confirm">
              <p className="practice-confirm-help">
                選好後按「確定答案」。
              </p>
              <p role="status" className="practice-selection">
                {selected ? `已選擇：${selected}` : "尚未選擇答案"}
              </p>
              <Button
                type="button"
                size="lg"
                disabled={!selected || ending || exitRequested.current}
                onClick={() => confirmChoice()}
              >
                <CheckCircle2 aria-hidden="true" />
                確定答案
              </Button>
            </div>
          )}

        {feedbackContent && (
          <div
            role="status"
            className={
              "practice-feedback " +
              (!showFeedback ? "neutral" : feedback ? "correct" : "incorrect")
            }
          >
            {showFeedback && (feedback ? <CheckCircle2 /> : <XCircle />)}
            <b>{feedbackContent.title}</b>
            {!feedback &&
              feedbackContent.speechText &&
              canSpeakPracticeFeedback(run.mode, settings) && (
                <ReadAloudButton
                  label="報讀回饋"
                  speechText={feedbackContent.speechText}
                  className="feedback-speech"
                  disabled={
                    ending ||
                    exitRequested.current ||
                    recording ||
                    !!recognition.current ||
                    (run.mode === "card" && !ready)
                  }
                  onClick={readFeedback}
                />
              )}
            {feedbackContent.detail && <p>{feedbackContent.detail}</p>}
          </div>
        )}
        {checkpointError && (
          <p className="error" role="alert">
            {checkpointError}
          </p>
        )}
        {voiceMessage && (
          <p role="status" className="practice-voice-message">
            {voiceMessage}
          </p>
        )}
        {feedback !== null && run.mode === "card" && !ready && (
          <p role="status">正在報讀正確語詞…</p>
        )}
        <div className="practice-save-status" role="status">
          {saveState === "saving"
            ? preview
              ? "正在確認…"
              : "正在儲存練習紀錄…"
            : saveState === "saved"
              ? preview
                ? free
                  ? "答案已確認・只留在這個頁面。"
                  : "試作答案已確認・不留紀錄。"
                : deferredSave
                  ? "答案已確認，完成最後一題時一次儲存。"
                  : "本題已儲存。"
              : null}
        </div>
        {saveState === "error" && (
          <div className="error" role="alert">
            <p>
              {preview
                ? free
                  ? "自由練習尚未完成，請再試一次。"
                  : "試作尚未完成，請再試一次。"
                : "紀錄還沒儲存，請再試一次。"}
            </p>
            <p>{saveError}</p>
            <div className="row wrap">
              <Button
                disabled={ending}
                onClick={() =>
                  exitRequested.current
                    ? void leaveRun(exitIntent.current || "stop", true)
                    : void (deferredSave ? saveBatchAnswers() : savePending())
                }
              >
                {preview ? "重試" : "重新儲存"}
              </Button>
              <Button
                variant="outline"
                disabled={ending}
                onClick={leaveWithoutSaving}
              >
                {preview
                  ? free
                    ? "離開自由練習"
                    : "離開試作"
                  : checkpoint
                    ? "保留答案並回首頁"
                    : "返回首頁"}
              </Button>
            </div>
          </div>
        )}
        <div className="practice-next">
          {feedback !== null &&
            run.mode === "card" &&
            settings.cardReadAnswer && (
              <ReadAloudButton
                label="重聽語詞"
                speechText={q.speechText || q.word}
                disabled={ending || exitRequested.current}
                onClick={() => {
                  if (!ready || endingRef.current || exitRequested.current)
                    return;
                  setReady(false);
                  speak(q.speechText || q.word, () => setReady(true));
                }}
              />
            )}
          {ready && (
            <Button
              size="lg"
              disabled={saveState !== "saved" || ending}
              onClick={next}
            >
              {index === run.questions.length - 1 ? "完成練習" : "下一題"}
            </Button>
          )}
        </div>
      </section>
    );
  }
  const modes = SELECTABLE_PRACTICE_MODES.filter((k) => setup?.settings[k]),
    selectedModeGroup =
      PRACTICE_MODE_GROUPS.find((group) => group.id === modeGroup) ||
      PRACTICE_MODE_GROUPS[0],
    visibleModes = modes.filter((k) => selectedModeGroup.modes.includes(k)),
    modeGroups = PRACTICE_MODE_GROUPS.filter(
      (group) =>
        (group.id === "foundation" && group.modes.some((k) => modes.includes(k))) ||
        (showMoreModes &&
          (group.id === "all" || group.modes.some((k) => modes.includes(k)))),
    ),
    visibleLessons = setup
      ? filterStudentLessons(
          free && mode === "relation" ? setup.lessons.map((lesson: any) => ({ ...lesson, modeCounts: { ...lesson.modeCounts, relation: relationType ? lesson.relationCounts?.[relationType] || 0 : 0 } })) : setup.lessons,
          mode,
          setup.settings,
          lessonSearch,
          availableOnly,
        )
      : [];
  return (
    <section className={`literacy-home${practiceAccessibilityClass}`}>
      <div className="section-heading">
        <div>
          <h2>{free ? "開始練習" : "識字語詞練習"}</h2>
          {!free && <p className="muted">
            {setup ? getBook(setup.bookId).label : "正在載入老師設定…"}
          </p>}
          {setup && !free && (
            <div className="student-support-status" role="status" aria-label="目前啟用的易讀設定">
              <CheckCircle2 aria-hidden="true" />
              <span>
                顯示設定：{settings?.interfaceScale === "large" ? "大字級" : "標準字級"}・
                {settings?.highContrast ? "高對比" : "一般色彩"}
              </span>
              {supportLabels.length > 0 && <small>支援：{supportLabels.join("・")}</small>}
            </div>
          )}
        </div>
        {!free && <Button
          variant="outline"
          disabled={busy || taskBusy}
          onClick={() => void refresh()}
        >
          更新設定
        </Button>}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {checkpoint && !preview && (
        <section
          className="card practice-pending-notice"
          aria-label="待儲存答案"
        >
          <h3>有一題已確認的答案待檢查</h3>
          <p>請恢復原練習，先與伺服器核對，再決定是否重新儲存。</p>
          <div className="row wrap">
            <Button
              disabled={busy || taskBusy}
              onClick={() => void openSavedRun(checkpoint.payload.id, "resume")}
            >
              恢復待儲存練習
            </Button>
            <Button
              variant="outline"
              disabled={busy || taskBusy}
              onClick={discardCheckpoint}
            >
              放棄這份暫存
            </Button>
          </div>
        </section>
      )}
      {checkpointError && (
        <p className="muted" role="status">
          {checkpointError}
        </p>
      )}
      {setup && (
        <>
          {!free && <StudentQuickGuide
            modeCount={modes.length}
            speechEnabled={speechEnabled}
          />}
          
          {(!free || freeTeacherToolsTarget) && (free ? createPortal(<PracticeProgress
            api={api}
            title="我的練習紀錄（存在這台裝置）"
            note="最多保留 30 筆；可在設定清除"
            overview={overview}
            busy={busy || taskBusy || !!checkpoint}
            preview={preview}
            onResume={(id) => void openSavedRun(id, "resume")}
            onRetry={(id) => void openSavedRun(id, "retry")}
          />, freeTeacherToolsTarget!) : <PracticeProgress
            api={api}
            title={free ? "我的練習紀錄（存在這台裝置）" : undefined}
            note={free ? "最多保留 30 筆；可在設定清除" : undefined}
            overview={overview}
            busy={busy || taskBusy || !!checkpoint}
            preview={preview}
            onResume={(id) => void openSavedRun(id, "resume")}
            onRetry={(id) => void openSavedRun(id, "retry")}
          />)}
          {overviewError && (
            <p className="muted practice-overview-error" role="status">
              {overviewError}
            </p>
          )}
          {!free && <PracticeDeviceCheck
            readingMethod={settings?.readingMethod}
            busy={busy || taskBusy}
            onSpeak={() => speak("你好，現在可以開始練習。")}
          />}
          {voiceMessage && (
            <p role="status" className="practice-voice-message">
              {voiceMessage}
            </p>
          )}
          {preview && !free && (
            <details className="preview-practice-settings">
              <summary>目前套用的練習設定</summary>
              <p>
                每次{" "}
                {(settings.questionCount ?? 0) === 0
                  ? "全部題目"
                  : `${settings.questionCount ?? 0} 題`}
                ・一般選擇題 {settings.choiceCount ?? 4} 個選項・語速{" "}
                {settings.speechRate} 倍・
                {settings.speechVoiceName || "裝置預設中文語音"}
              </p>
              <p>
                字卡答後回饋：{settings.cardFeedback ? "開啟" : "關閉"}
                ・字卡答後報讀：{settings.cardReadAnswer ? "開啟" : "關閉"}
                ・朗讀注音：{settings.voiceShowPinyin ? "顯示" : "隱藏"}
                ・句子報讀：{settings.sentenceRead ? "開啟" : "關閉"}
                ・句子自動報讀：
                {sentenceAutoSpeechEnabled(settings) ? "開啟" : "關閉"}
                ・句子與選項注音：
                {settings.sentenceShowPinyin ? "顯示" : "隱藏"}・新模式報讀：
                {settings.activityRead !== false ? "開啟" : "關閉"}・分類注音：
                {settings.categoryShowPinyin ? "顯示" : "隱藏"}・排序注音：
                {settings.orderingShowPinyin ? "顯示" : "隱藏"}
              </p>
            </details>
          )}
          {modes.length > 0 && <h3 id="practice-mode-step">1 選練習方式</h3>}
          {modes.length > 0 && (
            <div className="practice-mode-filter-wrap">
              <div
                className="practice-mode-filter"
                role="group"
                aria-label="篩選練習方式"
              >
                {modeGroups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    aria-pressed={modeGroup === group.id}
                    disabled={busy || taskBusy}
                    onClick={() => {
                      setModeGroup(group.id);
                      setShowMoreModes(group.id !== "foundation");
                      if (!group.modes.includes(mode)) {
                        const next = modes.find((item) =>
                          group.modes.includes(item),
                        );
                        if (next) setMode(next);
                      }
                    }}
                  >
                    {group.label}
                  </button>
                ))}
                {PRACTICE_MODE_GROUPS.some((group) => group.id !== "foundation" && group.modes.some((k) => modes.includes(k))) && (
                  <button
                    type="button"
                    className="practice-mode-more"
                    aria-expanded={showMoreModes}
                    disabled={busy || taskBusy}
                    onClick={() => {
                      const next = !showMoreModes;
                      setShowMoreModes(next);
                      if (next) {
                        setModeGroup("all");
                      } else {
                        setModeGroup("foundation");
                        if (!PRACTICE_MODE_GROUPS.find((group) => group.id === "foundation")?.modes.includes(mode)) setMode("listening");
                      }
                    }}
                  >
                {showMoreModes ? "只看推薦 3 種" : `查看全部 ${modes.length} 種`}
                  </button>
                )}
              </div>
              {!free && <p className="practice-mode-filter-note" role="status">
                顯示 {visibleModes.length}／{modes.length} 種；老師設定不變。
              </p>}
            </div>
          )}
          <div
            className="literacy-mode-grid"
            role="group"
            aria-label="練習方式"
          >
            {visibleModes.map((k) => {
              const Icon = icons[k];
              return (
                <button
                  key={k}
                  disabled={busy || taskBusy}
                  aria-pressed={mode === k}
                  className={mode === k ? "selected" : ""}
                  onClick={() => setMode(k)}
                >
                  <Icon />
                  <b>{practiceLabels[k]}</b>
                  <span>{instructions[k]}</span>
                  {mode === k && <small className="mode-selection">目前選擇</small>}
                </button>
              );
            })}
          </div>
          {free && mode === "relation" && <div className="free-relation-choice" role="group" aria-label="請先選相近或相反">
            <b>請先選相近或相反</b>
            <button type="button" aria-pressed={relationType === "synonym"} onClick={() => setRelationType("synonym")}>相近</button>
            <button type="button" aria-pressed={relationType === "antonym"} onClick={() => setRelationType("antonym")}>相反</button>
          </div>}
          {!modes.length ? (
            <p className="empty-note">老師尚未開放練習模式。</p>
          ) : (
            <>
              <h3>{free ? "2 選課次" : `2 選擇課次，開始${practiceLabels[mode]}`}</h3>
              {free && mode === "relation" && !relationType ? null : !setup.lessons.length ? (
                <p className="empty-note">老師尚未開放本版本的練習課次。</p>
              ) : (
                <>
                  <div className="student-lesson-filters">
                    <label>
                      找課次
                      <input
                        type="search"
                        aria-label="搜尋練習課次"
                        placeholder="輸入課名或課號"
                        value={lessonSearch}
                        disabled={busy || taskBusy}
                        onChange={(event) =>
                          setLessonSearch(event.target.value)
                        }
                      />
                    </label>
                    <label className="student-lesson-available">
                      <input
                        type="checkbox"
                        checked={availableOnly}
                        disabled={busy || taskBusy}
                        onChange={(event) =>
                          setAvailableOnly(event.target.checked)
                        }
                      />
                      只看可開始的課次
                    </label>
                    {(lessonSearch || availableOnly) && (
                      <Button
                        variant="outline"
                        disabled={busy || taskBusy}
                        onClick={() => {
                          setLessonSearch("");
                          setAvailableOnly(false);
                        }}
                      >
                        清除課次篩選
                      </Button>
                    )}
                    <p role="status">
                      顯示 {visibleLessons.length}／{setup.lessons.length} 課
                    </p>
                  </div>
                  {!visibleLessons.length ? (
                    <p className="empty-note">
                      找不到符合的課次，請調整搜尋或清除篩選。
                    </p>
                  ) : (
                    <div className="literacy-lessons">
                      {visibleLessons.map((l: any) => (
                        <button
                          key={l.id}
                          disabled={
                            busy ||
                            taskBusy ||
                            !canStartPracticeLesson(l, mode, setup.settings)
                          }
                          onClick={() => void start(l.id)}
                        >
                          <b>第 {l.number} 課</b>
                          <span>{l.title}</span>
                          {overview && (
                            <small className="practice-lesson-status">
                              {lessonPracticeStatus(
                                overview,
                                setup.bookId,
                                l.id,
                                mode,
                              )}
                            </small>
                          )}
                          {mode === "sentence" && !l.sentenceCount ? (
                            <small>例句待老師設定</small>
                          ) : isActivityMode(mode) && !l.modeCounts?.[mode] ? (
                            <small>{free ? "這一課沒有題目" : "題目待老師設定"}</small>
                          ) : <>
                            {/* 題目不到 5 題時先提醒，避免一下子就做完。 */}
                            {(() => { const count = mode === "sentence" ? l.sentenceCount : isActivityMode(mode) ? l.modeCounts?.[mode] : undefined; return count > 0 && count < 5 ? <small className="lesson-few-hint">本課只有 {count} 題</small> : null; })()}
                            <small className="lesson-start-hint">開始練習 →</small>
                          </>}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
      {busy && <p role="status">正在確認練習內容…</p>}
    </section>
  );
}

