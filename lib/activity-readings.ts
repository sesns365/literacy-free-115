import {plainSentence} from './sentence-text';

export type ActivityReading={source:string;annotation?:string;speechText?:string};
export type ActivityReadings={prompt?:ActivityReading;options?:Record<string,ActivityReading>;examples?:Record<string,ActivityReading>;tokens?:Array<ActivityReading|null>;explanation?:ActivityReading};
type ReadingSources={prompt:string;options:string[];optionWords?:Record<string,string>;tokens:string[];explanation:string};
export type ActivityReadingEntry={key:string;label:string;source:string;reading?:ActivityReading;kind:'prompt'|'options'|'examples'|'tokens'|'explanation';index?:number;option?:string};

/** Stable labels/keys do not depend on an answer's shuffled display position. */
export function activityReadingEntries(question:ReadingSources&{readings?:ActivityReadings}):ActivityReadingEntry[]{
 const result:ActivityReadingEntry[]=[];
 if(question.prompt)result.push({key:'prompt',kind:'prompt',label:'題目／情境提示',source:question.prompt,reading:question.readings?.prompt});
 question.options.forEach((option,index)=>{
  result.push({key:'option:'+option,kind:'options',option,label:`選項 ${index+1}：${option}`,source:option,reading:question.readings?.options?.[option]});
  const source=question.optionWords?.[option];if(source)result.push({key:'example:'+option,kind:'examples',option,label:`「${option}」的例詞`,source,reading:question.readings?.examples?.[option]});
 });
 question.tokens.forEach((source,index)=>result.push({key:'token:'+index,kind:'tokens',index,label:`排序詞語 ${index+1}`,source,reading:question.readings?.tokens?.[index]||undefined}));
 if(question.explanation)result.push({key:'explanation',kind:'explanation',label:'作答後說明',source:question.explanation,reading:question.readings?.explanation});
 return result;
}

function validField(raw:unknown,source:string,label:string):ActivityReading|undefined{
 if(raw==null)return undefined;
 if(typeof raw!=='object'||Array.isArray(raw))throw Error(`${label}的讀音設定格式不正確。`);
 const value=raw as Record<string,unknown>;
 if(Object.keys(value).some(key=>!['source','annotation','speechText'].includes(key))||value.source!==source)throw Error(`${label}文字已修改，請重新編輯該段注音與報讀。`);
 const out:ActivityReading={source};
 if(value.annotation!==undefined){
  if(typeof value.annotation!=='string'||value.annotation.length>4000||plainSentence(value.annotation)!==source||plainSentence(value.annotation).includes('|')||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value.annotation))throw Error(`${label}注音須對應原來文字，請使用逐字注音編輯。`);
  if(value.annotation!==source)out.annotation=value.annotation;
 }
 if(value.speechText!==undefined){
  if(typeof value.speechText!=='string'||[...value.speechText].length>400||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value.speechText))throw Error(`${label}報讀請填 400 字以內文字。`);
  const speechText=value.speechText.trim();if(speechText)out.speechText=speechText;
 }
 return out.annotation||out.speechText?out:undefined;
}

/** Validate only teacher-authored corrections. Legacy definitions omit this. */
export function normalizeActivityReadings(raw:unknown,question:ReadingSources):ActivityReadings|undefined{
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('題目的注音與報讀設定格式不正確。');
 const value=raw as Record<string,unknown>;
 if(Object.keys(value).some(key=>!['prompt','options','examples','tokens','explanation'].includes(key)))throw Error('題目含有不支援的讀音欄位。');
 const out:ActivityReadings={};
 for(const kind of ['prompt','explanation'] as const){const field=validField(value[kind],question[kind],kind==='prompt'?'題目':'作答後說明');if(field)out[kind]=field;}
 for(const kind of ['options','examples'] as const){
  if(value[kind]===undefined)continue;
  const map=value[kind];if(!map||typeof map!=='object'||Array.isArray(map))throw Error('選項讀音格式不正確。');
  const items:Record<string,ActivityReading>=Object.create(null);
  for(const [key,rawField] of Object.entries(map)){
   const source=kind==='options'?question.options.includes(key)?key:undefined:question.optionWords?.[key];
   if(source===undefined)throw Error('讀音設定含有已移除的選項，請重新編輯。');
   const field=validField(rawField,source,`「${key}」${kind==='examples'?'例詞':''}`);if(field)items[key]=field;
  }
  if(Object.keys(items).length)out[kind]=items;
 }
 if(value.tokens!==undefined){
  if(!Array.isArray(value.tokens)||value.tokens.length!==question.tokens.length)throw Error('排序詞語讀音數量不符，請重新編輯。');
  const fields=value.tokens.map((field,index)=>validField(field,question.tokens[index],`排序詞語 ${index+1}`)||null);
  if(fields.some(Boolean))out.tokens=fields;
 }
 return Object.keys(out).length?out:undefined;
}

/** Editing visible text invalidates only that field; unaffected corrections remain. */
export function currentActivityReadings(question:ReadingSources&{readings?:ActivityReadings}):ActivityReadings|undefined{
 let result:ActivityReadings={};
 for(const entry of activityReadingEntries(question))if(entry.reading?.source===entry.source)result=setActivityReading(result,entry,entry.reading,question.tokens.length);
 return Object.keys(result).length?result:undefined;
}
export function setActivityReading(readings:ActivityReadings|undefined,entry:ActivityReadingEntry,reading:ActivityReading,tokenCount:number):ActivityReadings{
 const next={...readings};
 if(entry.kind==='tokens'){next.tokens=Array.from({length:tokenCount},(_,index)=>index===entry.index?reading:next.tokens?.[index]||null);}
 else if(entry.kind==='options'||entry.kind==='examples')next[entry.kind]={...next[entry.kind],[entry.option!]:reading};
 else next[entry.kind]=reading;
 return next;
}
