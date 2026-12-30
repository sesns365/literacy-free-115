'use client';
import {useEffect} from 'react';
import {Input} from '@/components/ui/input';
import type {ActivityDefinition} from '@/lib/practice-activities';
import {activityReadingEntries,setActivityReading,type ActivityReadings} from '@/lib/activity-readings';
import {sentenceTextTokens} from '@/lib/sentence-text';
import {speakText,cancelSpeech} from '@/lib/practice-speech';
import SentencePhoneticEditor from './sentence-phonetic-editor';
import {ReadAloudButton} from './read-aloud-button';
import {ActivityText} from './activity-text';

export default function ActivityReadingEditor({lessonId,question,disabled,onChange,onEditingChange}:{lessonId:number;question:ActivityDefinition;disabled:boolean;onChange:(readings:ActivityReadings)=>void;onEditingChange:(editing:boolean)=>void}){
 useEffect(()=>()=>cancelSpeech(),[question.id]);
 const entries=activityReadingEntries(question);
 return <details className="activity-reading-editor"><summary>注音與報讀設定（逐字修音、試聽）</summary><p className="muted">注音與語音可分別調整。修改顯示文字後，該段自訂讀音會清除；請再次檢查。完成後按「儲存本課題庫」。分類與排序的注音顯示，可在全班、分組或個別學生設定。</p><p className="muted">自訂注音用於畫面與學習單；報讀依裝置語音。若遇到破音字，可另外填寫報讀用文字並試聽，學生仍會看到原來文字。</p>
  {entries.map(entry=>{
   const current=entry.reading?.source===entry.source?entry.reading:undefined;
   const annotation=current?.annotation||entry.source,speechText=current?.speechText||entry.source.replaceAll('□','空格');
   const change=(fields:{annotation?:string;speechText?:string})=>onChange(setActivityReading(question.readings,entry,{...current,source:entry.source,...fields},question.tokens.length));
   return <div key={entry.key} className="activity-reading-field"><h5>{entry.label}</h5><div className="activity-reading-source"><ActivityText text={entry.source} tokens={sentenceTextTokens(annotation)} showZhuyin/></div>
    {entry.kind!=='explanation'&&<SentencePhoneticEditor activityText label="文字" lessonId={lessonId} word={entry.source} sentence={annotation} disabled={disabled} onEditingChange={onEditingChange} onApply={value=>change({annotation:value})}/>}
    <div className="activity-reading-speech"><label>自訂報讀文字（留空沿用原文）<Input disabled={disabled} aria-label={`${entry.label}的自訂報讀文字`} maxLength={400} value={current?.speechText||''} placeholder={entry.source.replaceAll('□','空格')} onChange={event=>change({speechText:event.target.value})}/></label><ReadAloudButton label={`試聽${entry.label}`} speechText={speechText} disabled={disabled} onClick={()=>speakText(speechText,{speechRate:.9})}/></div>
   </div>;
  })}
 </details>;
}
