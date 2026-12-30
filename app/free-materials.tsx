"use client";

// 自由練習版「我的題庫」：沿用老師後台的活動題庫與例句編輯器，
// 但改用存在本機的 API（lib/free-local-materials.ts），不需要登入。
import { useCallback, useMemo, useRef, useState } from "react";
import { ArrowLeft, Download, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBook } from "@/lib/curriculum";
import { MaterialApiContext } from "@/lib/material-api-context";
import {
  clearFreeMaterials,
  createLocalMaterialApi,
  exportFreeMaterials,
  importFreeMaterials,
  readFreeMaterials,
  saveImportedFreeMaterials,
  summarizeFreeMaterials,
  type FreeMaterials,
} from "@/lib/free-local-materials";
import ActivityMaterials from "./activity-materials";
import PracticeMaterials from "./practice-materials";
import "./free-materials.css";

type Tab = "activity" | "sentence" | "backup";
const modeNames: Record<string, string> = { shape: "形近字", category: "語詞分類", ordering: "排序造句", meaning: "詞義配對", relation: "同反義詞" };

function safeStorage(): Storage | null {
  try { const storage = window.localStorage; storage.getItem("probe"); return storage; } catch { return null; }
}

export default function FreeMaterials({ bookId, onClose, onChange }: { bookId: string; onClose: () => void; onChange: () => void }) {
  const storage = useMemo(safeStorage, []);
  const [materials, setMaterials] = useState<FreeMaterials>(() => (storage ? readFreeMaterials(storage) : { schema: 1, activities: {}, sentences: {} }));
  const [tab, setTab] = useState<Tab>("activity");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const changed = useCallback((next: FreeMaterials) => { setMaterials(next); onChange(); }, [onChange]);
  const localApi = useMemo(() => (storage ? createLocalMaterialApi(storage, changed) : null), [storage, changed]);
  const context = useMemo(() => (localApi ? { api: localApi, local: true } : null), [localApi]);
  const requested = useMemo(() => ({ bookId, lessonId: getBook(bookId).lessons[0].id, mode: "shape" as const, nonce: 0 }), [bookId]);
  const summary = summarizeFreeMaterials(materials);
  const onDirtyChange = useCallback((value: boolean) => setDirty(value), []);
  const onBusyChange = useCallback((value: boolean) => setBusy(value), []);

  function leaveEditor() {
    if (busy) return false;
    return !dirty || window.confirm("題目尚未儲存，要放棄修改嗎？");
  }
  function switchTab(next: Tab) {
    if (next === tab || !leaveEditor()) return;
    setDirty(false); setMessage(""); setError(""); setTab(next);
  }
  function close() { if (leaveEditor()) onClose(); }

  function download() {
    const blob = new Blob([exportFreeMaterials(materials)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const day = new Date().toISOString().slice(0, 10);
    link.href = url; link.download = `我的題庫-${day}.json`;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setError(""); setMessage("已下載備份檔。換裝置或分享時，在「匯入」選這個檔案即可。");
  }
  async function upload(file: File | undefined) {
    if (!file || !storage) return;
    setError(""); setMessage("");
    try {
      if (file.size > 4_000_000) throw new Error("檔案太大，請確認選的是題庫備份檔。");
      const result = importFreeMaterials(readFreeMaterials(storage), await file.text());
      if (!result.activities && !result.sentences) throw new Error("檔案裡沒有可以匯入的題目或例句。");
      saveImportedFreeMaterials(storage, result.materials);
      changed(result.materials); setEditorKey((value) => value + 1);
      setMessage(`已匯入 ${result.activities} 份課次題庫、${result.sentences} 句例句。${result.skipped ? `另有 ${result.skipped} 筆格式不符，已略過。` : ""}同一課同一模式以檔案內容為準，其他自訂內容保留。`);
    } catch (err) { setError((err as Error).message); }
    finally { if (fileInput.current) fileInput.current.value = ""; }
  }
  function clearAll() {
    if (!storage || !window.confirm("清除這台裝置上所有自訂題目與例句，全部恢復預設？建議先匯出備份。")) return;
    try { clearFreeMaterials(storage); changed(readFreeMaterials(storage)); setEditorKey((value) => value + 1); setError(""); setMessage("已全部恢復預設題庫。"); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <section className="free-materials" aria-labelledby="free-materials-title">
      <header className="free-materials-header">
        <div>
          <h2 id="free-materials-title">我的題庫</h2>
          <p>可修改、刪除系統題目，或新增自己的題目。內容只存在這台裝置的這個瀏覽器；換裝置、換瀏覽器或清除瀏覽資料前，請先到「備份與分享」匯出。</p>
        </div>
        <Button type="button" variant="outline" disabled={busy} onClick={close}><ArrowLeft aria-hidden="true" />回到練習</Button>
      </header>
      {!storage || !context ? (
        <p className="error" role="alert">這個瀏覽器目前無法儲存資料（可能是無痕視窗或已封鎖網站資料），所以無法使用「我的題庫」。</p>
      ) : (
        <>
          <div className="free-materials-tabs" role="tablist" aria-label="我的題庫">
            {([["activity", "活動題庫"], ["sentence", "句子選字例句"], ["backup", `備份與分享${summary.length ? `（已自訂 ${summary.length} 課）` : ""}`]] as [Tab, string][]).map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? "selected" : ""} disabled={busy} onClick={() => switchTab(value)}>{label}</button>
            ))}
          </div>
          <MaterialApiContext.Provider value={context}>
            {tab === "activity" && <ActivityMaterials key={`a${editorKey}`} onDirtyChange={onDirtyChange} onBusyChange={onBusyChange} requestedMaterial={requested} />}
            {tab === "sentence" && <PracticeMaterials key={`s${editorKey}`} onDirtyChange={onDirtyChange} onBusyChange={onBusyChange} requestedMaterial={requested} />}
          </MaterialApiContext.Provider>
          {tab === "backup" && (
            <div className="free-materials-backup">
              <h3>已自訂的課次</h3>
              {summary.length ? (
                <ul>{summary.map((row) => (
                  <li key={row.lessonId}><b>{row.label}</b><span>{[...row.modes.map((mode) => modeNames[mode] || mode), ...(row.sentenceWords.length ? [`例句 ${row.sentenceWords.length} 句`] : [])].join("、")}</span></li>
                ))}</ul>
              ) : <p className="muted">目前全部使用系統預設題庫。</p>}
              <h3>匯出與匯入</h3>
              <p className="muted">匯出檔可以當備份，也可以分享給其他老師或家長；對方在自由練習版的「我的題庫」匯入後，就能用同一套題目。匯入時，同一課同一模式會以檔案內容取代，其他自訂內容保留。</p>
              <div className="row wrap">
                <Button type="button" disabled={!summary.length} onClick={download}><Download aria-hidden="true" />匯出備份檔</Button>
                <Button type="button" variant="outline" onClick={() => fileInput.current?.click()}><Upload aria-hidden="true" />匯入備份檔</Button>
                <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="選擇題庫備份檔" onChange={(event) => void upload(event.target.files?.[0])} />
                <Button type="button" variant="outline" disabled={!summary.length} onClick={clearAll}><Trash2 aria-hidden="true" />全部恢復預設</Button>
              </div>
            </div>
          )}
          {message && <p className="post-save" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
