'use client';
import {useEffect,useMemo,useState} from 'react';
import {Pencil,RotateCcw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel} from '@/components/ui/alert-dialog';
import {useMaterialApi} from '@/lib/material-api-context';
import {normalizeSentencePhonetic,sentenceTextTokens,type SentenceToken} from '@/lib/sentence-text';
import {editSentencePhonetics} from '@/lib/sentence-editing';
import {SentenceText} from './sentence-prompt';

type Preview={sentence:string;tokens:SentenceToken[];automaticTokens:SentenceToken[]};
type Props={lessonId:number;word:string;sentence:string;disabled:boolean;onApply:(sentence:string)=>void;onEditingChange:(editing:boolean)=>void;activityText?:boolean;label?:string};
const isCharacter=(token:SentenceToken)=>!token.blank&&/^\p{Script=Han}$/u.test(token.text);
export default function SentencePhoneticEditor({lessonId,word,sentence,disabled,onApply,onEditingChange,activityText=false,label='句子'}:Props){
 const {api}=useMaterialApi();
 const [open,setOpen]=useState(false),[data,setData]=useState<Preview|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(''),[reload,setReload]=useState(0),[edits,setEdits]=useState<Record<number,string|null>>({}),[confirmClose,setConfirmClose]=useState(false);
 const sourceTokens=useMemo(()=>sentenceTextTokens(data?.sentence??sentence),[data?.sentence,sentence]);
 const valueAt=(index:number)=>Object.hasOwn(edits,index)?edits[index]||'':sourceTokens[index]?.phonetic||'';
 const changes=Object.entries(edits).filter(([key,value])=>{
  const original=sourceTokens[+key]?.phonetic||null;
  return (value?.trim()?normalizeSentencePhonetic(value)||value:null)!==original;
 }).map(([key,value])=>({index:+key,phonetic:value?.trim()?normalizeSentencePhonetic(value)||value:null}));
 const dirty=changes.length>0;
 const invalid=sourceTokens.flatMap((token,index)=>isCharacter(token)&&valueAt(index).trim()&&!normalizeSentencePhonetic(valueAt(index))?[index]:[]);
 const previewTokens=data?.tokens.map((token,index)=>Object.hasOwn(edits,index)?{...token,phonetic:valueAt(index).trim()?normalizeSentencePhonetic(valueAt(index))||undefined:data.automaticTokens[index]?.phonetic}:token);
 useEffect(()=>{
  if(!open)return;
  let active=true;setLoading(true);setError('');setData(null);
  api(activityText?{action:'previewActivityText',lesson:lessonId,text:sentence}:{action:'previewPracticeSentence',lesson:lessonId,word,sentence}).then(value=>{if(active)setData(value)}).catch(e=>{if(active)setError((e as Error).message)}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[open,lessonId,word,sentence,reload,activityText]);
 useEffect(()=>{if(!open||!dirty)return;const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[open,dirty]);
 useEffect(()=>()=>onEditingChange(false),[onEditingChange]);
 function begin(){setEdits({});setData(null);setError('');setConfirmClose(false);setOpen(true);onEditingChange(true)}
 function close(){setOpen(false);setConfirmClose(false);onEditingChange(false)}
 function requestClose(){if(dirty)setConfirmClose(true);else close()}
 function update(index:number,value:string|null){setEdits(previous=>({...previous,[index]:value}))}
 function restoreAll(){setEdits(Object.fromEntries(sourceTokens.flatMap((token,index)=>isCharacter(token)?[[index,null]]:[])))}
 function apply(){if(!data||loading||invalid.length||!dirty)return;try{const next=editSentencePhonetics(data.sentence,changes);onApply(next);close()}catch(e){setError((e as Error).message)}}
 return <>
  <Button type="button" variant="outline" disabled={disabled||!sentence.trim()} onClick={begin}><Pencil/>逐字編輯{label}注音</Button>
  <Dialog open={open} onOpenChange={value=>{if(!value)requestClose()}}><DialogContent className="sentence-phonetic-dialog"><DialogTitle>逐字編輯{label}注音</DialogTitle><DialogDescription>每格對應句子中的一個字，相同字可設定不同讀音。留空沿用自動注音；一聲不用加調號，輕聲可填「ㄓㄜ˙」。</DialogDescription>
   <p className="sentence-editor-context">{activityText?'目前文字':'目前語詞'}：<strong>{word}</strong>。注音控制畫面顯示；報讀仍依裝置語音，請另外試聽確認。</p>
   {loading?<p role="status">正在載入句子注音…</p>:error&&!data?<div className="error" role="alert"><p>{error}</p><Button type="button" variant="outline" onClick={()=>setReload(value=>value+1)}>重新載入注音</Button></div>:data&&<>
    <div className="sentence-editor-preview"><strong>即時預覽</strong><div className="sentence-prompt"><SentenceText sentence={data.sentence} tokens={previewTokens} showZhuyin/></div>{invalid.length>0&&<p className="error" role="alert">請修正標示的注音欄位：只能填一個字的注音與聲調。</p>}</div>
    <div className="sentence-editor-toolbar"><p>淡字為自動注音，輸入後改用自訂讀音。</p><Button type="button" variant="outline" onClick={restoreAll} disabled={!sourceTokens.some((token,index)=>isCharacter(token)&&!!valueAt(index))}><RotateCcw/>全部恢復自動</Button></div>
    <div className="sentence-phonetic-grid">{sourceTokens.map((token,index)=>isCharacter(token)?<label className={'sentence-phonetic-cell'+(invalid.includes(index)?' has-error':'')} key={index}>
     <span className="sentence-character"><b>{token.text}</b><small>第 {index+1} 格</small></span><Input value={valueAt(index)} placeholder={data.automaticTokens[index]?.phonetic||'未找到注音'} aria-label={`第 ${index+1} 格「${token.text}」的注音`} aria-invalid={invalid.includes(index)} aria-describedby={invalid.includes(index)?`sentence-phonetic-error-${index}`:undefined} onChange={e=>update(index,e.target.value)} maxLength={12} spellCheck={false} autoComplete="off"/>
     <span className="sentence-phonetic-source">{valueAt(index).trim()?'自訂注音':'沿用自動'}</span><Button type="button" variant="ghost" disabled={!valueAt(index)} onClick={()=>update(index,null)} aria-label={`第 ${index+1} 格「${token.text}」恢復自動注音`}>恢復自動</Button>{invalid.includes(index)&&<small className="error" id={`sentence-phonetic-error-${index}`}>請填注音，如 ㄓㄨˋ</small>}
    </label>:<div key={index} className={'sentence-phonetic-static'+(token.blank?' is-blank':'')} aria-label={token.blank?'作答空格，不設定注音':token.text.trim()?`標點「${token.text}」`:'空白'}><b>{token.blank?'＿＿':token.text.trim()||'␣'}</b><small>{token.blank?'作答空格':token.text.trim()?'標點':'空白'}</small></div>)}</div>
    {error&&<p className="error" role="alert">{error}</p>}
   </>}
   <div className="sentence-editor-footer"><p role="status">{dirty?'注音修改尚未套用。':activityText?'套用後，仍需按「儲存本課題庫」才會提供學生使用。':'套用後，仍需按「儲存例句」才會提供學生使用。'}</p><Button type="button" variant="outline" onClick={requestClose}>取消</Button><Button type="button" disabled={loading||!data||!dirty||invalid.length>0} onClick={apply}>{activityText?'套用到題庫草稿':'套用到例句'}</Button></div>
  </DialogContent></Dialog>
  <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>放棄尚未套用的注音修改？</AlertDialogTitle><AlertDialogDescription>這些注音尚未套用到{activityText?'題庫草稿':'例句'}。選擇繼續編輯可保留目前內容。</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>繼續編輯</AlertDialogCancel><Button type="button" onClick={close}>放棄修改</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
 </>;
}
