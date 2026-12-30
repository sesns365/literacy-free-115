'use client';
import {useEffect,useState} from 'react';
import {getBook} from '@/lib/curriculum';
import {SELECTABLE_PRACTICE_MODES,practiceLabels,type PracticeMode} from '@/lib/practice-settings';
import {renderPaperWorksheet,type PaperSheetKind,type PaperWorksheetPacket} from '@/lib/paper-print';
import {paperDownloadFilename} from '@/lib/paper-download';
import {loadPaperFontCss} from '@/lib/paper-font-assets';
import {WORKSHEET_FONTS,getWorksheetFont} from '@/lib/worksheet-fonts';
import {Button} from '@/components/ui/button';

export default function FreeWorksheets({bookId,onClose}:{bookId:string;onClose:()=>void}){
 const book=getBook(bookId);
 const [lesson,setLesson]=useState(book.lessons[0]?.id||0),[mode,setMode]=useState<PracticeMode>('sentence'),[limit,setLimit]=useState('all'),[showZhuyin,setShowZhuyin]=useState(false),[font,setFont]=useState('iansui');
 const [packet,setPacket]=useState<PaperWorksheetPacket|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [previewKind,setPreviewKind]=useState<PaperSheetKind>('student'),[fontCss,setFontCss]=useState('');
 const [available,setAvailable]=useState<number|null>(null),[countError,setCountError]=useState('');
 useEffect(()=>{let active=true;setAvailable(null);setCountError('');setLimit('all');void import('@/lib/free-practice-api').then(m=>m.buildFreeWorksheet(bookId,lesson,mode,'all',false)).then(p=>{if(active)setAvailable(p.availableCount)}).catch(e=>{if(active){setAvailable(0);setCountError((e as Error).message)}});return()=>{active=false}},[bookId,lesson,mode]);
 useEffect(()=>{let active=true;setFontCss('');if(packet)void loadPaperFontCss(font).then(css=>{if(active)setFontCss(css)}).catch(()=>{if(active)setMessage('預覽字型載入失敗，請檢查網路。')});return()=>{active=false}},[font,!!packet]);
 const current=book.lessons.find(item=>item.id===lesson);
 function reset(){setPacket(null);setMessage('')}
 async function generate(){setBusy(true);setMessage('');try{const {buildFreeWorksheet}=await import('@/lib/free-practice-api');setPacket(await buildFreeWorksheet(bookId,lesson,mode,limit==='all'?'all':Number(limit),showZhuyin&&getWorksheetFont(font).annotated));}catch(e){setPacket(null);setMessage((e as Error).message)}finally{setBusy(false)}}
 async function download(kind:PaperSheetKind,extension:'pdf'|'docx'){
  if(!packet||busy)return;setBusy(true);setMessage('');
  try{
   let blob:Blob;
   if(extension==='pdf'){const css=await loadPaperFontCss(font);const {createWorksheetPdf}=await import('@/lib/paper-pdf');blob=await createWorksheetPdf(renderPaperWorksheet(packet,kind,false,{fontId:font,fontCss:css}));}
   else{const {buildPaperDocx}=await import('@/lib/paper-docx');const bytes=buildPaperDocx(packet,kind,font,{},'');blob=new Blob([new Uint8Array(bytes).buffer],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});}
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=paperDownloadFilename(packet,kind,font,extension,'');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('下載完成。');
  }catch(e){setMessage('下載失敗：'+(e as Error).message)}finally{setBusy(false)}
 }
 return <section className="free-worksheets" aria-label="紙本學習單">
  <div className="free-worksheet-heading"><h2>紙本學習單</h2><Button type="button" variant="outline" onClick={onClose} disabled={busy}>回到練習</Button></div>
  <div className="free-worksheet-form">
   <label>課次<select value={lesson} onChange={e=>{setLesson(Number(e.target.value));reset()}}>{book.lessons.map(item=><option key={item.id} value={item.id}>第 {item.number} 課 {item.title}</option>)}</select></label>
   <label>練習方式<select value={mode} onChange={e=>{setMode(e.target.value as PracticeMode);reset()}}>{SELECTABLE_PRACTICE_MODES.map(item=><option key={item} value={item}>{practiceLabels[item]}</option>)}</select></label>
   <label>題數<select value={limit} disabled={available===null||available===0} onChange={e=>{setLimit(e.target.value);reset()}}><option value="all">全部題目{available!==null?`（${available} 題）`:''}</option>{Array.from({length:available||0},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} 題</option>)}</select></label>
   <label>字體<select value={font} onChange={e=>{const next=e.target.value,enabled=getWorksheetFont(next).annotated;setFont(next);setShowZhuyin(enabled);setPacket(p=>p?{...p,showZhuyin:enabled}:p)}}>{WORKSHEET_FONTS.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
  </div>
  <label className="free-worksheet-toggle"><input type="checkbox" checked={showZhuyin} disabled={!getWorksheetFont(font).annotated} onChange={e=>{const checked=e.target.checked;setShowZhuyin(checked);setPacket(p=>p?{...p,showZhuyin:checked}:p)}}/>顯示注音</label>
  {countError&&<p role="status">{countError}</p>}
  <Button type="button" onClick={()=>void generate()} disabled={busy||!current||!available}>{busy?'處理中…':available===null?'正在計算題數…':'產生學習單'}</Button>
  {packet&&<div className="free-worksheet-result"><strong>第 {packet.lesson.number} 課・{packet.modeLabel}・{packet.questions.length} 題</strong><div className="free-worksheet-actions"><Button type="button" variant="outline" onClick={()=>void download('student','docx')} disabled={busy}>學生卷 Word</Button><Button type="button" variant="outline" onClick={()=>void download('teacher','docx')} disabled={busy}>教師卷 Word</Button><Button type="button" variant="outline" onClick={()=>void download('student','pdf')} disabled={busy}>學生卷 PDF</Button><Button type="button" variant="outline" onClick={()=>void download('teacher','pdf')} disabled={busy}>教師卷 PDF</Button><a href="./fonts/worksheet-fonts.zip" download>下載芫荽字型</a></div><small>標楷體須安裝在使用的裝置上。</small><div className="free-worksheet-actions"><Button type="button" variant={previewKind==='student'?'default':'outline'} onClick={()=>setPreviewKind('student')}>預覽學生卷</Button><Button type="button" variant={previewKind==='teacher'?'default':'outline'} onClick={()=>setPreviewKind('teacher')}>預覽教師卷</Button></div><iframe className="free-worksheet-preview" title={previewKind==='student'?'學生卷預覽':'教師卷預覽'} sandbox="allow-same-origin" srcDoc={renderPaperWorksheet(packet,previewKind,false,{fontId:font,fontCss})}/></div>}
  {message&&<p role="status">{message}</p>}
 </section>;
}
