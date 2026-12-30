"use client";

import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { books, DEFAULT_BOOK } from "@/lib/curriculum";
import { PRACTICE_FONT_OPTIONS, type PracticeFont } from "@/lib/practice-settings";
import { chineseVoices, speakText, type SpeechOptions } from "@/lib/practice-speech";
import type { StudentApi } from "@/lib/student-preview-api";
import LiteracyPractice from "./literacy-practice";
import { FreeZhuyinContext } from "./word-prompt";
import {readFreeCorrections,writeFreeCorrection,type FreeCorrections} from "@/lib/free-phonetic-corrections";
import {resources} from "./related-resources";
import "./free-practice.css";

// 自由練習的出題引擎連同例句、詞義、同反義與讀音詞庫約 1 MB。
// 改成第一次真的要用時才下載，班級版學生打開首頁就不必載入這些資料。
// 與 lib/free-practice-api.ts 的 FREE_PRACTICE_STUDENT_ID 相同。
const FREE_PRACTICE_STUDENT_ID = "free-local";
// 「我的題庫」編輯器只在打開時才下載。
const FreeMaterials = lazy(() => import("./free-materials"));
const FreeWorksheets = lazy(() => import("./free-worksheets"));
let freeEngine: Promise<typeof import("@/lib/free-practice-api")> | null = null;
function loadFreeEngine() {
  freeEngine ??= import("@/lib/free-practice-api").catch((error) => {
    freeEngine = null; // 網路中斷時，下一次操作可以重新下載
    throw error;
  });
  return freeEngine;
}
function lazyFreePracticeApi(bookId: string, questionCount: number): StudentApi {
  let api: Promise<StudentApi> | null = null;
  return async (body?: any, action?: string) => {
    api ??= loadFreeEngine().then(async (engine) => { await engine.prepareFreeBook(bookId); return engine.createFreePracticeApi(bookId, questionCount, engine.storedFreeMaterials(), engine.storedFreeRuns(bookId)); }).catch((error) => {
      api = null;
      throw Object.assign(new Error("練習資料下載失敗，請確認網路後再試一次。"), { cause: error });
    });
    return (await api)(body, action);
  };
}

export default function FreePractice({ onBack }: { onBack?: () => void }) {
  const options = books.filter((book) => book.lessons.length > 0);
  const [bookId, setBookId] = useState(DEFAULT_BOOK);
  const [live, setLive] = useState(false);
  const [font, setFont] = useState<PracticeFont>("system");
  const [questionCount, setQuestionCount] = useState(0);
  const [fontStorageError, setFontStorageError] = useState(false);
  const [speech, setSpeech] = useState<SpeechOptions>({ speechRate: 0.9 });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showReadingZhuyin, setShowReadingZhuyin] = useState(true);
  const [showQuestionZhuyin, setShowQuestionZhuyin] = useState(false);
  const [corrections, setCorrections] = useState<FreeCorrections>({});
  const [correctionTarget, setCorrectionTarget] = useState<HTMLDivElement | null>(null);
  const [teacherToolsTarget, setTeacherToolsTarget] = useState<HTMLDivElement | null>(null);
  const [editingMaterials, setEditingMaterials] = useState(false);
  const [editingWorksheets, setEditingWorksheets] = useState(false);
  const [materialsVersion, setMaterialsVersion] = useState(0);
  const materialsChanged = useCallback(() => setMaterialsVersion((value) => value + 1), []);
  useEffect(() => {
    try {
      const savedCount = Number(localStorage.getItem("zhuyin-free-question-count"));
      if ([5, 10, 15, 0].includes(savedCount) && localStorage.getItem("zhuyin-free-question-count") !== null) setQuestionCount(savedCount);
      const saved = localStorage.getItem("zhuyin-free-practice-font");
      setShowReadingZhuyin(localStorage.getItem("zhuyin-free-reading-zhuyin") !== "false");
      const combined=localStorage.getItem("zhuyin-free-all-question-zhuyin");
      setShowQuestionZhuyin(combined===null ? localStorage.getItem("zhuyin-free-question-zhuyin")==="true" || localStorage.getItem("zhuyin-free-listening-zhuyin")==="true" : combined==="true");
      setCorrections(readFreeCorrections(localStorage));
      if (saved === "iansuiZhuyin") {
        setFont("system");
        localStorage.setItem("zhuyin-free-practice-font", "system");
      } else if (saved && Object.hasOwn(PRACTICE_FONT_OPTIONS, saved)) setFont(saved as PracticeFont);
      const savedSpeech = JSON.parse(localStorage.getItem("zhuyin-free-practice-speech") || "null");
      if (savedSpeech && typeof savedSpeech === "object") setSpeech({
        speechRate: typeof savedSpeech.speechRate === "number" && savedSpeech.speechRate >= 0.5 && savedSpeech.speechRate <= 1.2 ? savedSpeech.speechRate : 0.9,
        speechVoiceURI: typeof savedSpeech.speechVoiceURI === "string" ? savedSpeech.speechVoiceURI : "",
        speechVoiceName: typeof savedSpeech.speechVoiceName === "string" ? savedSpeech.speechVoiceName : "",
        speechVoiceLang: typeof savedSpeech.speechVoiceLang === "string" ? savedSpeech.speechVoiceLang : "",
      });
    } catch { setFontStorageError(true); }
    if (!("speechSynthesis" in window)) return;
    const updateVoices = () => setVoices(chineseVoices(window.speechSynthesis.getVoices()));
    updateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", updateVoices);
  }, []);
  function changeSpeech(next: SpeechOptions) {
    setSpeech(next);
    try { localStorage.setItem("zhuyin-free-practice-speech", JSON.stringify(next)); setFontStorageError(false); }
    catch { setFontStorageError(true); }
  }
  function changeCorrection(key:string,value:string[]|null){
    try{setCorrections(writeFreeCorrection(localStorage,corrections,key,value));return true}catch{return false}
  }
  // 先在背景下載出題引擎與目前這一冊的詞表。
  useEffect(() => { void loadFreeEngine().then((engine) => engine.prepareFreeBook(bookId)).catch(() => {}); }, [bookId]);
  // materialsVersion：我的題庫存檔後重新出題。
  const api = useMemo(() => lazyFreePracticeApi(bookId, questionCount), [bookId, questionCount, materialsVersion]);
  const selectedBook = books.find((book) => book.id === bookId) || options[0];

  return (
    <section className="free-practice-page" aria-label="自由練習版">
      <div className={`free-practice-intro${live ? " free-practice-intro-live" : ""}`}>
        <div className="free-practice-title-row">
          <div>
            {!live && <p className="eyebrow"><Sparkles aria-hidden="true" />免登入練習</p>}
            <div className="free-practice-title-settings">
              <h1 id="free-practice-title">自由練習版</h1>
      <details className="free-settings" name="free-header-tools">
        <summary aria-label="練習設定"><Settings aria-hidden="true" /></summary>
        <div className="free-settings-panel">
          <strong>練習設定</strong>
          <label>每次題數<select value={questionCount} disabled={live} onChange={(event) => {
            const value = Number(event.target.value);
            setQuestionCount(value);
            try { localStorage.setItem("zhuyin-free-question-count", String(value)); setFontStorageError(false); }
            catch { setFontStorageError(true); }
          }}><option value={0}>全部題目</option><option value={5}>5 題</option><option value={10}>10 題</option><option value={15}>15 題</option></select></label>
          <label>字體<select value={font} onChange={(event) => {
            const value = event.target.value as PracticeFont;
            setFont(value);
            try { localStorage.setItem("zhuyin-free-practice-font", value); setFontStorageError(false); }
            catch { setFontStorageError(true); }
          }}>{Object.entries(PRACTICE_FONT_OPTIONS).filter(([value]) => value !== "iansuiZhuyin").map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>語音<select value={voices.some((voice) => voice.voiceURI === speech.speechVoiceURI) ? speech.speechVoiceURI : ""} onChange={(event) => {
            const voice = voices.find((item) => item.voiceURI === event.target.value);
            changeSpeech({ ...speech, speechVoiceURI: voice?.voiceURI || "", speechVoiceName: voice?.name || "", speechVoiceLang: voice?.lang || "" });
          }}><option value="">裝置預設</option>{voices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name}（{voice.lang}）</option>)}</select></label>
          <label>語速 <output>{(speech.speechRate ?? 0.9).toFixed(2)} 倍</output><input type="range" min="0.5" max="1.2" step="0.05" value={speech.speechRate ?? 0.9} onChange={(event) => changeSpeech({ ...speech, speechRate: Number(event.target.value) })} /></label>
          <label className="free-reading-toggle"><input type="checkbox" checked={showReadingZhuyin} onChange={(event) => { setShowReadingZhuyin(event.target.checked); try { localStorage.setItem("zhuyin-free-reading-zhuyin", String(event.target.checked)); setFontStorageError(false); } catch { setFontStorageError(true); } }} />朗讀時顯示注音</label>
          <label className="free-reading-toggle"><input type="checkbox" checked={showQuestionZhuyin} onChange={(event) => { setShowQuestionZhuyin(event.target.checked); try { localStorage.setItem("zhuyin-free-all-question-zhuyin", String(event.target.checked)); setFontStorageError(false); } catch { setFontStorageError(true); } }} />題目與選項顯示注音</label>
          <button type="button" onClick={() => speakText("一起來練習。", speech)}>試聽</button>
          <button type="button" disabled={live} onClick={() => {
            if (!window.confirm("清除這台裝置上所有自由練習紀錄（含未完成的練習）？")) return;
            void loadFreeEngine().then((engine) => { engine.clearFreeRuns(localStorage); setMaterialsVersion((value) => value + 1); setFontStorageError(false); }).catch(() => setFontStorageError(true));
          }}>清除練習紀錄</button>
          <div ref={setCorrectionTarget} />
          {fontStorageError && <small role="status">無法記住設定</small>}
        </div>
      </details>
      {!live && !editingMaterials && !editingWorksheets && <details className="free-teacher-tools" name="free-header-tools">
        <summary>老師工具</summary>
        <div className="free-teacher-tools-panel">
          <Button type="button" variant="outline" onClick={() => setEditingMaterials(true)}><BookOpen aria-hidden="true" />我的題庫</Button>
          <Button type="button" variant="outline" onClick={() => setEditingWorksheets(true)}>紙本學習單</Button>
          <div ref={setTeacherToolsTarget} />
        </div>
      </details>}
      {!live && <details className="free-related-menu" name="free-header-tools"><summary>相關連結</summary><div className="free-related-panel">{resources.map(resource=><a key={resource.href} href={resource.href} target="_blank" rel="noopener noreferrer">{resource.title} ↗</a>)}</div></details>}
            </div>
          </div>
          {!live && onBack && (
            <Button variant="outline" disabled={live} onClick={onBack}>
              <ArrowLeft aria-hidden="true" />回入口
            </Button>
          )}
        </div>
        {!live && <label className="free-book-picker">
          <span>115 學年度</span>
          <select value={bookId} disabled={live} onChange={(event) => setBookId(event.target.value)}>
            {options.map((book) => <option key={book.id} value={book.id}>{book.label}</option>)}
          </select>
          <small>{selectedBook?.lessons.length || 0} 課可練習</small>
        </label>}
      </div>
      {editingWorksheets ? <Suspense fallback={<p role="status">正在載入學習單…</p>}><FreeWorksheets key={bookId} bookId={bookId} onClose={()=>setEditingWorksheets(false)} /></Suspense> : editingMaterials ? <Suspense fallback={<p role="status">正在載入題庫編輯器…</p>}>
        <FreeMaterials bookId={bookId} onClose={() => setEditingMaterials(false)} onChange={materialsChanged} />
      </Suspense> : <FreeZhuyinContext.Provider value={true}><LiteracyPractice
        key={`${bookId}:${materialsVersion}`}
        studentId={FREE_PRACTICE_STUDENT_ID}
        onLiveChange={setLive}
        api={api}
        preview
        free
        freeFont={font}
        freeSpeech={speech}
        freeReadingZhuyin={showReadingZhuyin}
        freeQuestionZhuyin={showQuestionZhuyin}
        freeBookId={bookId}
        freeCorrections={corrections}
        onFreeCorrection={changeCorrection}
        freeCorrectionTarget={correctionTarget}
        freeTeacherToolsTarget={teacherToolsTarget}
      /></FreeZhuyinContext.Provider>}
    </section>
  );
}


