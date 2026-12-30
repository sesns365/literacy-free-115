import {shuffle} from './curriculum';
import {getPracticePicture} from './picture-catalog';
import {isShapeWord,upgradeShapeDefinition} from './shape-words';
import {normalizeActivityReadings,currentActivityReadings,type ActivityReadings} from './activity-readings';

export const ACTIVITY_MODES=['shape','category','ordering','picture','meaning','relation'] as const;
export type ActivityMode=typeof ACTIVITY_MODES[number];
export type ActivityDefinition={id:string;prompt:string;answer:string;options:string[];optionWords?:Record<string,string>;tokens:string[];alternatives:string[][];explanation:string;focusWord:string;readings?:ActivityReadings;imageId?:string;relationType?:'synonym'|'antonym'};
export const isActivityMode=(mode:unknown):mode is ActivityMode=>ACTIVITY_MODES.includes(mode as ActivityMode);

function text(value:unknown,label:string,max:number,optional=false){
 if(typeof value!=='string')throw Error(`${label}格式不正確。`);
 const result=value.trim();
 if((!optional&&!result)||[...result].length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(result))throw Error(`${label}請填${optional?'寫':'入 1 至'} ${max} 字以內的文字。`);
 return result;
}
function strings(value:unknown,label:string,min:number,max:number,itemMax:number,preserveWhitespace=false){
 if(!Array.isArray(value)||value.length<min||value.length>max)throw Error(`${label}請提供 ${min} 至 ${max} 個項目。`);
 return value.map(v=>{const clean=text(v,label,itemMax);if(preserveWhitespace&&[...v].length>itemMax)throw Error(`${label}每項請使用 ${itemMax} 字以內。`);return preserveWhitespace?v:clean;});
}
function sameTokens(a:string[],b:string[]){return a.length===b.length&&[...a].sort().every((value,index)=>value===[...b].sort()[index]);}
const han=(value:string)=>/^\p{Script=Han}$/u.test(value);

// Teacher definitions are the canonical content; generated runs shuffle copies only.
export function normalizeActivityDefinitions(mode:ActivityMode,value:unknown):ActivityDefinition[]{
 if(!isActivityMode(mode))throw Error('請選擇有效的新練習模式。');
 if(!Array.isArray(value)||value.length>50)throw Error('每課每種模式最多可設定 50 題。');
 const ids=new Set<string>();
 return value.map((raw,index)=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error(`第 ${index+1} 題格式不正確。`);
  const id=text(raw.id,'題目編號',100);
  if(!/^[A-Za-z0-9:._-]+$/.test(id)||ids.has(id))throw Error('題目編號無效或重複，請重新新增題目。');
  ids.add(id);
  const prompt=text(raw.prompt,'題目',120,mode==='ordering');
  const explanation=text(raw.explanation??'','答後說明',300,true),focusWord=text(raw.focusWord??'','練習語詞',100,true);
  const finish=(question:ActivityDefinition)=>{const readings=normalizeActivityReadings(raw.readings,question);return {...question,...(readings?{readings}:{})};};
  if(mode==='ordering'){
   const tokens=strings(raw.tokens,'排序詞語',3,10,60,true);
   if([...tokens.join('')].length>300)throw Error('排序句子請使用 300 字以內。');
   if(new Set(tokens).size<2)throw Error('排序題至少需要兩個不同的詞語。');
   if(!Array.isArray(raw.alternatives??[])||(raw.alternatives??[]).length>5)throw Error('每題最多設定 5 種其他可接受順序。');
   const alternatives:string[][]=[];
   for(const alternative of raw.alternatives??[]){
    const parts=strings(alternative,'其他可接受順序',tokens.length,tokens.length,60,true);
    if(!sameTokens(parts,tokens))throw Error('其他可接受順序必須使用本題全部詞語，不能增加或漏掉詞語。');
    if(parts.join('')!==tokens.join('')&&!alternatives.some(item=>item.join('')===parts.join('')))alternatives.push(parts);
   }
   return finish({id,prompt,answer:tokens.join(''),options:[],tokens,alternatives,explanation,focusWord});
  }
  const answer=text(raw.answer,'正確答案',30),options=strings(raw.options,'選項',2,6,30);
  if(mode==='picture'){const image=getPracticePicture(raw.imageId);if(!image)throw Error('請選擇圖庫中的圖片。');if(!image.words.includes(answer))throw Error('正確語詞須與所選圖片相符：'+image.words.join('、')+'。');if(options.filter(option=>image.words.includes(option)).length!==1)throw Error('同一張圖片只能有一個相符的選項，請調整其他選項。')}
  if(mode==='relation'&&!['synonym','antonym'].includes(raw.relationType))throw Error('請選擇同義詞或反義詞。');
  if((mode==='picture'||mode==='meaning')&&prompt.includes(answer))throw Error('題目提示不應直接包含正確語詞。');
  if(new Set(options).size!==options.length||!options.includes(answer))throw Error('選項不能重複，且必須包含正確答案。');
  if(mode==='shape'){
   if(!han(answer)||options.some(option=>!han(option)))throw Error('形近字的正確答案與選項都須為一個國字。');
   const legacy=han(prompt)&&prompt===answer;
   if(!legacy&&(!/^[\p{Script=Han}□]{2,20}$/u.test(prompt)||[...prompt].filter(char=>char==='□').length!==1))throw Error('挖空語詞須為 2～20 字，並以一個 □ 標示要選字的位置。');
   if(!legacy&&focusWord&&focusWord!==prompt.replace('□',answer))throw Error('完整語詞須與挖空語詞填入正確答案後的結果相同。');
   if(!legacy||raw.optionWords!==undefined){
    const source=raw.optionWords;
    if(!source||typeof source!=='object'||Array.isArray(source)||Object.keys(source).length!==options.length||Object.keys(source).some(char=>!options.includes(char)))throw Error('每個形近字選項都須填入一個配對語詞。');
    const optionWords:Record<string,string>={};
    for(const char of options){
     const word=text(source[char],`「${char}」的配對語詞`,20);
     if(!isShapeWord(word)||!word.includes(char))throw Error(`「${char}」的配對語詞須為 2～20 個國字，且包含「${char}」。`);
     optionWords[char]=word;
    }
    return finish({id,prompt,answer,options,optionWords,tokens:[],alternatives:[],explanation,focusWord:focusWord||prompt.replace('□',answer)});
   }
  }
  return finish({id,prompt,answer,options,tokens:[],alternatives:[],explanation,focusWord,...(mode==='picture'?{imageId:raw.imageId}:{}),...(mode==='relation'?{relationType:raw.relationType}:{})});
 });
}

export function buildActivityQuestions(mode:ActivityMode,definitions:ActivityDefinition[]){
 return definitions.map(source=>{
  const definition=mode==='shape'?upgradeShapeDefinition(source):source;
  const q={...definition,...(definition.readings?{readings:currentActivityReadings(definition)}:{}),word:definition.focusWord||definition.prompt||definition.answer,meaning:definition.explanation,phonetics:[] as string[],sentence:''};
  if(mode!=='ordering')return {...q,options:shuffle(q.options),acceptedAnswers:[q.answer]};
  const order=shuffle(q.tokens.map((_,index)=>index));
  let tokens=order.map(index=>q.tokens[index]);
  // A shuffled tile tray should not already show the reference answer.
  if(tokens.join('')===q.answer){const other=tokens.findIndex(value=>value!==tokens[0]);if(other>=0){[order[0],order[other]]=[order[other],order[0]];tokens=order.map(index=>q.tokens[index]);}}
  return {...q,tokens,...(q.readings?.tokens?{readings:{...q.readings,tokens:order.map(index=>q.readings!.tokens![index])}}:{}),acceptedAnswers:[q.answer,...q.alternatives.map(parts=>parts.join(''))]};
 });
}

export type PracticeAnswer={questionId:string;word:string;outcome?:'matched'|'skipped'|'teacher';rating?:'independent'|'prompted'|'practice';selected?:string;correct?:boolean};
// Shared by production saves and teacher preview, with legacy snapshot support.
export function gradePracticeAnswer(mode:string,q:any,body:any):PracticeAnswer{
 if(mode==='reading'){
  if(!['matched','skipped'].includes(body.outcome))throw Error('請選擇本題的有效朗讀結果。');
  return {questionId:q.id,word:q.word,outcome:body.outcome};
 }
 if(mode==='ordering'){
  const order=body.order,tokens=q.tokens;
  if(!Array.isArray(tokens)||!Array.isArray(order)||order.length!==tokens.length||new Set(order).size!==tokens.length||order.some(i=>!Number.isInteger(i)||i<0||i>=tokens.length))throw Error('請將本題全部詞語各使用一次，再確認順序。');
  const selected=order.map(i=>tokens[i]).join(''),accepted=Array.isArray(q.acceptedAnswers)?q.acceptedAnswers:[q.answer];
  return {questionId:q.id,word:q.word,selected,correct:accepted.includes(selected)};
 }
 if(typeof body.answer!=='string'||!Array.isArray(q.options)||!q.options.includes(body.answer))throw Error('請選擇本題的有效答案。');
 return {questionId:q.id,word:q.word,selected:body.answer,correct:body.answer===(q.answer??q.word)};
}
