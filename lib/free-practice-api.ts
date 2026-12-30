import { DEFAULT_BOOK, getBook, shuffle, type Lesson } from "./curriculum";
import {
  ACTIVITY_MODES,
  buildActivityQuestions,
  gradePracticeAnswer,
  isActivityMode,
  type ActivityMode,
} from "./practice-activities";
import { defaultActivityDefinitions } from "./activity-defaults";
import {
  DEFAULT_PRACTICE,
  mergePractice,
  PRACTICE_MODES,
  type PracticeMode,
} from "./practice-settings";
import { plainSentence } from "./sentence-text";
import { annotateSentence } from "./sentence-phonetics";
import { annotateActivityQuestions } from "./activity-annotations";
import { choicePool } from "./listening-pool";
import { activityCatalogs } from "./activity-catalogs";
import { loadFreeBookData } from "./free-book-data";
import type { StudentApi } from "./student-preview-api";
import { customActivityDefinitions, customSentence, customSentenceSpeech, readFreeMaterials, type FreeMaterials } from "./free-local-materials";

export const FREE_PRACTICE_STUDENT_ID = "free-local";

/** 這台裝置「我的題庫」的自訂內容；無法讀取時視為沒有自訂。 */
export function storedFreeMaterials(): FreeMaterials | undefined {
  try { return typeof window === "undefined" ? undefined : readFreeMaterials(window.localStorage); } catch { return undefined; }
}

type FreeWord = (Lesson["words"][number] & { sentence: string });
type FreeRun = {
  id: string;
  studentId: string;
  bookId: string;
  lesson: { id: number; number: number; title: string };
  mode: PracticeMode;
  questions: any[];
  settings: ReturnType<typeof mergePractice>;
  savedAnswers: any[];
  status: "active" | "completed" | "stopped";
  started: number;
  updated: number;
  finished: number | null;
  retrySourceId?: string;
};

const copy = <T,>(value: T): T => structuredClone(value);

// ---- 這台裝置的練習紀錄（重新整理後仍可繼續上次練習、錯題再練習）----
export const FREE_RUNS_PREFIX = "zhuyin-free-runs-v1:";
const MAX_FREE_RUNS = 30;
export type FreeRunStore = { load(): unknown; save(runs: FreeRun[]): void };
type StorageLike = Pick<Storage, "getItem" | "setItem"> & Partial<Pick<Storage, "removeItem" | "key" | "length">>;
/** 每一冊各自存一份；儲存空間不足時先刪掉最舊的已完成紀錄。 */
export function localRunStore(storage: StorageLike, bookId: string): FreeRunStore {
  const key = FREE_RUNS_PREFIX + bookId;
  return {
    load: () => { try { return JSON.parse(storage.getItem(key) || "[]"); } catch { return []; } },
    save(runs) {
      let rows = runs;
      for (let attempt = 0; attempt < 4; attempt++) {
        try { storage.setItem(key, JSON.stringify(rows)); return; }
        catch { rows = rows.filter((run) => run.status === "active").concat(rows.filter((run) => run.status !== "active").slice(0, Math.floor(rows.length / 2))); }
      }
    },
  };
}
export function storedFreeRuns(bookId: string): FreeRunStore | undefined {
  try { return typeof window === "undefined" ? undefined : localRunStore(window.localStorage, bookId); } catch { return undefined; }
}
/** 清除這台裝置所有冊別的自由練習紀錄。 */
export function clearFreeRuns(storage: StorageLike) {
  const keys: string[] = [];
  for (let index = 0; index < (storage.length || 0); index++) { const key = storage.key?.(index); if (key?.startsWith(FREE_RUNS_PREFIX)) keys.push(key); }
  for (const key of keys) storage.removeItem?.(key);
}
function validRun(value: any, bookId: string): value is FreeRun {
  return !!value && typeof value.id === "string" && value.id.length <= 120 && value.bookId === bookId
    && !!value.lesson && Number.isSafeInteger(value.lesson.id) && PRACTICE_MODES.includes(value.mode)
    && Array.isArray(value.questions) && value.questions.length > 0 && Array.isArray(value.savedAnswers)
    && value.savedAnswers.length <= value.questions.length && ["active", "completed", "stopped"].includes(value.status)
    && Number.isFinite(value.started) && Number.isFinite(value.updated) && !!value.settings && typeof value.settings === "object";
}
const sentenceCatalog = activityCatalogs.sentences;

/** 出題前先下載這一冊的詞表（例句、詞義、同反義、詞性）。 */
export const prepareFreeBook = loadFreeBookData;

/** 自由練習每次題數：5、10、15 或 0（全部）；預設全部。 */
export const FREE_QUESTION_COUNTS = [5, 10, 15, 0] as const;
function freeSettings(questionCount = 0) {
  return mergePractice({
    ...DEFAULT_PRACTICE,
    questionCount: (FREE_QUESTION_COUNTS as readonly number[]).includes(questionCount) ? questionCount : 0,
    choiceCount: 3,
    meaningLevel: "plain",
    sentenceAutoRead: false,
    readingMethod: "recognition",
    interfaceScale: "large",
  });
}

// 「我的題庫」存在本機的自訂內容；沒有自訂時一律用系統預設。
function lessonWords(lesson: Lesson, materials?: FreeMaterials): FreeWord[] {
  return lesson.words.map((word) => ({
    ...word,
    sentence: customSentence(materials, lesson.id, word.word) ?? (sentenceCatalog[word.id] || ""),
  }));
}

function freeActivityDefinitions(mode: ActivityMode, words: FreeWord[], settings: ReturnType<typeof freeSettings>, lesson?: Lesson, materials?: FreeMaterials) {
  // 使用者自訂的題目照單全收（存檔時已檢查過），不再套用系統預設的篩選。
  const custom = lesson ? customActivityDefinitions(materials, lesson.id, mode) : undefined;
  if (custom) return custom;
  const definitions = defaultActivityDefinitions(mode, words, { meaningLevel: settings.meaningLevel });
  // Do not invent distractors: only ask shape questions with four vetted choices.
  return mode === "shape" ? definitions.filter((question) => question.options.length >= 4) : definitions;
}

/** 使用與自由練習相同的課次、例句和自訂活動題目建立學習單。 */
export async function buildFreeWorksheet(bookId: string, lessonId: number, mode: PracticeMode, limit: number | 'all', showZhuyin: boolean) {
  await prepareFreeBook(bookId);
  const lesson = getBook(bookId).lessons.find(item => item.id === lessonId);
  if (!lesson || !PRACTICE_MODES.includes(mode) || mode === 'picture') throw new Error('請選擇有效的課次和練習方式。');
  const materials = storedFreeMaterials();
  const words = lessonWords(lesson, materials).map(word => ({...word, sentenceSpeech: customSentenceSpeech(materials, lesson.id, word.word) || undefined}));
  const definitions = isActivityMode(mode) ? freeActivityDefinitions(mode, words, freeSettings(), lesson, materials) : [];
  const {buildPaperWorksheet} = await import('./paper-build');
  return buildPaperWorksheet({...lesson, words}, mode, limit, showZhuyin, definitions, {...(await import('./paper-format')).paperFormat(), choiceCount: 4});
}

function lessonSetup(lesson: Lesson, settings: ReturnType<typeof freeSettings>, materials?: FreeMaterials) {
  const words = lessonWords(lesson, materials);
  const relations = freeActivityDefinitions("relation", words, settings, lesson, materials);
  const modeCounts = Object.fromEntries(
    ACTIVITY_MODES.map((mode) => [
      mode,
      freeActivityDefinitions(mode, words, settings, lesson, materials).length,
    ]),
  );
  return {
    id: lesson.id,
    number: lesson.number,
    title: lesson.title,
    sentenceCount: new Set(
      words
        .filter((word) => word.sentence.includes("[  ]"))
        .map((word) => word.word),
    ).size,
    modeCounts,
    relationCounts: {
      synonym: relations.filter((item) => item.relationType !== "antonym").length,
      antonym: relations.filter((item) => item.relationType === "antonym").length,
    },
  };
}

function setupFor(bookId: string, questionCount?: number, materials?: FreeMaterials) {
  const book = getBook(bookId);
  const settings = freeSettings(questionCount);
  return {
    studentId: FREE_PRACTICE_STUDENT_ID,
    studentName: "自由練習",
    bookId: book.id,
    settings,
    lessons: book.lessons.map((lesson) => lessonSetup(lesson, settings, materials)),
  };
}

function simpleQuestions(
  lesson: Lesson,
  mode: Exclude<PracticeMode, ActivityMode>,
  settings: ReturnType<typeof freeSettings>,
  materials?: FreeMaterials,
) {
  const words = lessonWords(lesson, materials);
  const unique = [...new Map(words.map((word) => [word.word, word])).values()];
  const questionLimit = settings.questionCount === 0 ? undefined : settings.questionCount;
  // 聽音配對固定 4 個選項，從本課語詞庫隨機抽誘答；其他模式維持自由練習的 3 個選項。
  const choiceCount = ["listening", "card", "sentence"].includes(mode) ? 4 : settings.choiceCount;
  const pool = choicePool(lesson, unique, mode, choiceCount);
  return shuffle(
    unique
      .filter((word) => mode !== "sentence" || word.sentence.includes("[  ]"))
      .map((word) => {
        const options =
          mode === "reading"
            ? []
            : shuffle([
                word.word,
                ...shuffle(
                  [
                    ...new Set(
                      pool
                        .filter(
                          (item) =>
                            !["listening", "card"].includes(mode) ||
                            item.phonetics.join(" ") !== word.phonetics.join(" "),
                        )
                        .map((item) => item.word),
                    ),
                  ].filter((value) => value !== word.word),
                ).slice(0, choiceCount - 1),
              ]);
        return {
          ...word,
          speechText: word.speechText || word.word,
          options,
          optionPhonetics: Object.fromEntries(options.map(value => [value, annotateSentence(value, pool).map(token => token.phonetic || "")])),
          ...(mode === "sentence"
            ? {
                sentenceTokens: annotateSentence(word.sentence, words),
                sentenceSpeech: customSentenceSpeech(materials, lesson.id, word.word) || plainSentence(word.sentence),
                optionSpeechTexts: Object.fromEntries(
                  options.map((value) => [
                    value,
                    pool.find((item) => item.word === value)?.speechText || value,
                  ]),
                ),
              }
            : {}),
        };
      }),
  ).slice(0, questionLimit);
}

function questionsFor(
  lesson: Lesson,
  mode: PracticeMode,
  settings: ReturnType<typeof freeSettings>,
  relationType?: "synonym" | "antonym",
  materials?: FreeMaterials,
) {
  if (isActivityMode(mode)) {
    const words = lessonWords(lesson, materials);
    const definitions = freeActivityDefinitions(mode, words, settings, lesson, materials);
    const questionLimit = settings.questionCount === 0 ? undefined : settings.questionCount;
    const selected = mode === "relation" ? definitions.filter((item) => (item.relationType || "synonym") === relationType) : definitions;
    return annotateActivityQuestions(shuffle(buildActivityQuestions(mode, selected)).slice(0, questionLimit), words);
  }
  return simpleQuestions(lesson, mode, settings, materials);
}

function progress(run: FreeRun) {
  return {
    status: run.status,
    total: run.questions.length,
    answered: run.savedAnswers.length,
    correct:
      run.mode === "reading"
        ? null
        : run.savedAnswers.filter((answer) => answer.correct).length,
    matched: run.savedAnswers.filter((answer) => answer.outcome === "matched").length,
    skipped: run.savedAnswers.filter((answer) => answer.outcome === "skipped").length,
    started: run.started,
    updated: run.updated,
    finished: run.finished,
  };
}

function packet(run: FreeRun) {
  const retryQuestionIds = run.savedAnswers
    .map((answer, index) => ({ answer, question: run.questions[index] }))
    .filter(({ answer }) =>
      run.mode === "reading"
        ? answer.outcome === "skipped" ||
          (answer.outcome === "teacher" && answer.rating === "practice")
        : !answer.correct,
    )
    .map(({ question }) => question?.id)
    .filter(Boolean);
  return copy({
    ...run,
    progress: progress(run),
    retryQuestionIds,
    reviewUpdated: null,
  });
}

function summary(run: FreeRun) {
  const p = progress(run);
  return {
    id: run.id,
    studentId: FREE_PRACTICE_STUDENT_ID,
    bookId: run.bookId,
    lesson: run.lesson.id,
    lessonTitle: run.lesson.title,
    lessonNumber: run.lesson.number,
    mode: run.mode,
    status: run.status,
    answered: p.answered,
    total: p.total,
    correct: p.correct,
    matched: p.matched,
    skipped: p.skipped,
    updated: p.updated,
    started: p.started,
    finished: p.finished,
    wrongCount: packet(run).retryQuestionIds.length,
    canResume: run.status === "active",
    canRetry: run.status !== "active" && packet(run).retryQuestionIds.length > 0,
    retrySourceId: run.retrySourceId || null,
    settings: copy(run.settings),
  };
}

export function createFreePracticeApi(bookId: string, questionCount?: number, materials?: FreeMaterials, store?: FreeRunStore): StudentApi {
  const runs = new Map<string, FreeRun>();
  const saved = store?.load();
  if (Array.isArray(saved)) for (const run of saved) if (validRun(run, bookId) && !runs.has(run.id)) runs.set(run.id, run);
  const persist = () => {
    if (!store) return;
    const rows = [...runs.values()].sort((a, b) => b.updated - a.updated);
    const kept = rows.filter((run) => run.status === "active").concat(rows.filter((run) => run.status !== "active")).slice(0, MAX_FREE_RUNS);
    for (const run of rows) if (!kept.includes(run)) runs.delete(run.id);
    store.save(kept);
  };
  const setup = setupFor(bookId, questionCount, materials);

  const overview = (body: any = {}) => {
    const rows = [...runs.values()].sort((a, b) => b.updated - a.updated);
    const summaries = rows.map(summary);
    const lessonMap = new Map<string, any>();
    for (const run of rows) {
      const key = `${run.bookId}|${run.lesson.id}|${run.mode}`;
      const p = progress(run);
      const current = lessonMap.get(key) || {
        bookId: run.bookId,
        lesson: run.lesson.id,
        lessonTitle: run.lesson.title,
        lessonNumber: run.lesson.number,
        mode: run.mode,
        attempts: 0,
        completed: 0,
        active: 0,
        lastUpdated: run.updated,
        lastRunId: run.id,
        totalAnswered: 0,
        totalCorrect: 0,
        matched: 0,
        skipped: 0,
      };
      current.attempts += 1;
      current.completed += Number(run.status === "completed");
      current.active += Number(run.status === "active");
      current.lastUpdated = Math.max(current.lastUpdated, run.updated);
      current.totalAnswered += p.answered;
      current.totalCorrect += p.correct || 0;
      current.matched += p.matched;
      current.skipped += p.skipped;
      lessonMap.set(key, current);
    }
    // 與班級版相同的篩選與分頁（練習進度面板會送出這些條件）。
    const matches = (row: ReturnType<typeof summary>) =>
      (!body.mode || body.mode === "all" || row.mode === body.mode) && (!body.lesson || body.lesson === "all" || row.lesson === Number(body.lesson));
    const active = summaries.filter((row) => row.status === "active" && matches(row) && body.activeState !== "unavailable");
    const recent = summaries.filter((row) => row.status !== "active" && matches(row));
    const activeOffset = Math.max(0, Number(body.activeOffset) || 0), recentOffset = Math.max(0, Number(body.recentOffset) || 0);
    const pageSize = Math.min(100, Math.max(1, Number(body.pageSize) || 100));
    return {
      studentId: FREE_PRACTICE_STUDENT_ID,
      active: active.slice(activeOffset, activeOffset + pageSize),
      recent: recent.slice(recentOffset, recentOffset + pageSize),
      activeTotal: active.length,
      recentTotal: recent.length,
      activeOffset,
      recentOffset,
      activeHasMore: activeOffset + pageSize < active.length,
      recentHasMore: recentOffset + pageSize < recent.length,
      lessonProgress: [...lessonMap.values()],
    };
  };

  const getRun = (id: string) => {
    const run = runs.get(id);
    if (!run) throw Object.assign(new Error("找不到這次自由練習，請重新選擇課次。"), { status: 404 });
    return run;
  };

  const handle = async (body?: any) => {
    if (!body) return { studentId: FREE_PRACTICE_STUDENT_ID, studentName: "自由練習" };
    if (body.action === "practiceSetup") return copy(setup);
    if (body.action === "studentPracticeOverview") return overview(body);
    if (body.action === "studentPracticeTasks") return { studentId: FREE_PRACTICE_STUDENT_ID, tasks: [] };
    if (body.action === "startPractice") {
      const prior = runs.get(body.id);
      if (prior) return packet(prior);
      const lesson = getBook(bookId).lessons.find((item) => item.id === Number(body.lesson));
      const mode = body.mode as PracticeMode;
      if (!lesson || !PRACTICE_MODES.includes(mode))
        throw new Error("請選擇有效的課次與練習方式。");
      if (mode === "relation" && body.relationType !== "synonym" && body.relationType !== "antonym")
        throw new Error("請先選相近或相反。");
      const questions = questionsFor(lesson, mode, setup.settings, body.relationType, materials);
      if (!questions.length) throw new Error("這一課目前沒有可用的練習題，請換一課試試看。");
      const now = Date.now();
      const run: FreeRun = {
        id: body.id || `free-${crypto.randomUUID()}`,
        studentId: FREE_PRACTICE_STUDENT_ID,
        bookId,
        lesson: { id: lesson.id, number: lesson.number, title: lesson.title },
        mode,
        questions: copy(questions),
        settings: copy(["listening", "card", "sentence", "shape"].includes(mode) ? { ...setup.settings, choiceCount: 4 } : setup.settings),
        savedAnswers: [],
        status: "active",
        started: now,
        updated: now,
        finished: null,
      };
      runs.set(run.id, run);
      return packet(run);
    }
    if (body.action === "resumePractice") {
      const run = getRun(body.id);
      if (run.status !== "active" && !(body.reconcile === true && run.status === "completed"))
        throw new Error("這次自由練習已結束，請重新選擇課次。");
      return packet(run);
    }
    if (body.action === "retryPractice") {
      const source = getRun(body.sourceId);
      if (source.status === "active") throw new Error("請先完成這次自由練習。");
      const questions = source.questions.filter((_, index) => {
        const answer = source.savedAnswers[index];
        return source.mode === "reading"
          ? answer?.outcome === "skipped" ||
              (answer?.outcome === "teacher" && answer?.rating === "practice")
          : answer && !answer.correct;
      });
      if (!questions.length) throw new Error("這次沒有需要再練習的題目。");
      const now = Date.now();
      const run: FreeRun = {
        ...copy(source),
        id: body.id || `free-${crypto.randomUUID()}`,
        questions: copy(questions),
        savedAnswers: [],
        status: "active",
        started: now,
        updated: now,
        finished: null,
        retrySourceId: source.id,
      };
      runs.set(run.id, run);
      return packet(run);
    }
    if (body.action === "savePracticeAnswer") {
      const run = getRun(body.id);
      const question = run.questions[body.index];
      if (!question || question.id !== body.questionId) throw new Error("題目順序已變更，請重新開始這次練習。");
      const answer = gradePracticeAnswer(run.mode, question, body);
      if (body.index < run.savedAnswers.length) return { saved: false, preview: true, progress: progress(run) };
      if (run.status !== "active" || body.index !== run.savedAnswers.length)
        throw new Error("請依序完成目前題目。");
      run.savedAnswers.push(answer);
      run.updated = Date.now();
      if (run.savedAnswers.length === run.questions.length) {
        run.status = "completed";
        run.finished = run.updated;
      }
      return { saved: false, preview: true, progress: progress(run) };
    }
    if (body.action === "savePracticeAnswers") {
      const run = getRun(body.id);
      if (!Array.isArray(body.answers) || body.answers.length !== run.questions.length)
        throw new Error("請完成全部題目後再儲存。");
      run.savedAnswers = run.questions.map((question, index) =>
        gradePracticeAnswer(run.mode, question, body.answers[index]),
      );
      run.updated = Date.now();
      run.status = "completed";
      run.finished = run.updated;
      return { saved: false, preview: true, progress: progress(run) };
    }
    if (body.action === "previewManualReading") {
      const run = getRun(body.id);
      const question = run.questions[body.index];
      if (run.mode !== "reading" || !question || question.id !== body.questionId)
        throw new Error("這題目前不能使用教師聽讀。");
      run.savedAnswers.push({
        questionId: question.id,
        word: question.word,
        outcome: "teacher",
        rating: body.rating,
      });
      run.updated = Date.now();
      if (run.savedAnswers.length === run.questions.length) {
        run.status = "completed";
        run.finished = run.updated;
      }
      return packet(run);
    }
    if (body.action === "stopPractice") {
      const run = getRun(body.id);
      run.status = "stopped";
      run.updated = Date.now();
      run.finished = run.updated;
      return { saved: false, preview: true, progress: progress(run) };
    }
    throw new Error("自由練習目前不支援這項操作。");
  };
  const writes = new Set(["startPractice", "retryPractice", "savePracticeAnswer", "savePracticeAnswers", "previewManualReading", "stopPractice"]);
  return async (body?: any) => {
    const result = await handle(body);
    if (writes.has(body?.action)) persist();
    return result;
  };
}

