'use client';
import {useState} from 'react';
import {normalizeSentencePhonetic} from '@/lib/sentence-text';
import {correctionFields,type FreeCorrections} from '@/lib/free-phonetic-corrections';

export function FreePhoneticEditor({book,mode,question,corrections,onChange}:{book:string;mode:string;question:any;corrections:FreeCorrections;onChange:(key:string,value:string[]|null)=>boolean}){
 const fields=correctionFields(book,mode,question);
 const [selected,setSelected]=useState(fields[0]?.key||'');
 const field=fields.find(item=>item.key===selected)||fields[0];
 const [draft,setDraft]=useState<string[]|null>(null),[message,setMessage]=useState('');
 const [selectedPosition,setSelectedPosition]=useState(-1);
 if(!field)return null;
 const baseline=corrections[field.key]||field.phonetics,values=draft||baseline;
 const positions=field.chars.map((char,i)=>/^\p{Script=Han}$/u.test(char)?i:-1).filter(i=>i>=0);
 const position=positions.includes(selectedPosition)?selectedPosition:positions[0];
 function save(){
  const normalized=field.chars.map((char,i)=>{
   const value=(values[i]||'').trim();
   if(!/^\p{Script=Han}$/u.test(char))return '';
   if(value===(baseline[i]||''))return value;
   return value ? normalizeSentencePhonetic(value) : '';
  });
  if(normalized.some(value=>value===null)){setMessage('請輸入正確的注音，例如 ㄔㄤˊ。');return;}
  if(onChange(field.key,normalized as string[])){setDraft(null);setMessage('已儲存在這台裝置。');}else setMessage('無法儲存，請檢查瀏覽器儲存空間。');
 }
 return <details className="free-phonetic-editor"><summary>修正注音</summary>
  <label>選擇文字<select value={field.key} onChange={event=>{if(draft&&!window.confirm('注音尚未儲存，確定切換文字？'))return;setSelected(event.target.value);setSelectedPosition(-1);setDraft(null);setMessage('')}}>{fields.map((item,i)=><option key={item.key+':'+i} value={item.key}>{item.label}</option>)}</select></label>
  <div className="free-phonetic-fields"><label>選擇字<select aria-label="選擇要修正的字" value={String(position)} onChange={event=>{setSelectedPosition(Number(event.target.value));setMessage('')}}>{positions.map(i=><option key={i} value={String(i)}>{`第 ${i+1} 字`}{field.hideChars?'':`：${field.chars[i]}`}</option>)}</select></label><label>注音<input aria-label="修改注音" value={values[position]||''} onChange={event=>{const next=[...values];next[position]=event.target.value;setDraft(next);setMessage('')}} placeholder="注音"/></label></div>
  <div className="free-phonetic-actions"><button type="button" onClick={save}>儲存注音</button><button type="button" disabled={!corrections[field.key]} onClick={()=>{if(onChange(field.key,null)){setDraft(null);setMessage('已還原原本注音。')}else setMessage('無法儲存，請檢查瀏覽器儲存空間。')}}>還原</button></div>
  <p>只修改本題的顯示注音，不改變報讀聲音。</p>{message&&<p role="status">{message}</p>}
 </details>;
}
