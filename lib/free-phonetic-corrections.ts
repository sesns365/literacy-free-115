import type {SentenceToken} from './sentence-text';

export type FreeCorrections = Record<string, string[]>;
export type CorrectionField = {key:string; label:string; chars:string[]; phonetics:string[]; hideChars?:boolean};
export const FREE_CORRECTIONS_KEY='zhuyin-free-corrections-v1';
export function readFreeCorrections(storage:Pick<Storage,'getItem'>):FreeCorrections {
 try{const value=JSON.parse(storage.getItem(FREE_CORRECTIONS_KEY)||'{}');if(!value||typeof value!=='object'||Array.isArray(value))return {};return Object.fromEntries(Object.entries(value).filter(([,item])=>Array.isArray(item)&&item.every(v=>typeof v==='string'))) as FreeCorrections}catch{return {}}
}
export function writeFreeCorrection(storage:Pick<Storage,'setItem'>,current:FreeCorrections,key:string,value:string[]|null):FreeCorrections {
 const next={...current};if(value===null)delete next[key];else next[key]=value;storage.setItem(FREE_CORRECTIONS_KEY,JSON.stringify(next));return next;
}
const keyFor=(book:string,mode:string,id:string,kind:string,text:string)=>JSON.stringify([book,mode,id,kind,text]);

/** Keys include the complete original text so edits never silently move to another sentence. */
export function correctionFields(book:string,mode:string,q:any):CorrectionField[] {
 if(!q?.id)return [];
 const fields:CorrectionField[]=[];
 const add=(kind:string,label:string,text:string,tokens:SentenceToken[],hideChars=false)=>{
  if(!tokens.some(t=>/^\p{Script=Han}$/u.test(t.text)))return;
  fields.push({key:keyFor(book,mode,q.id,kind,text),label,chars:tokens.map(t=>t.text),phonetics:tokens.map(t=>t.phonetic||''),hideChars});
 };
 const fromWord=(text:string,phonetics:string[])=>Array.from(text).map((char,i)=>({text:char,phonetic:phonetics[i]||''}));
 if((mode==='card'||mode==='reading') && q.word && Array.isArray(q.phonetics))add('word','題目',q.word,fromWord(q.word,q.phonetics),mode==='card');
 if(Array.isArray(q.sentenceTokens))add('sentence','題目',q.sentence||'',q.sentenceTokens);
 if(Array.isArray(q.promptTokens))add('prompt','題目',q.prompt||'',q.promptTokens);
 for(const option of q.options||[]){
  const tokens=q.optionTokens?.[option] || (q.optionPhonetics?.[option] ? fromWord(option,q.optionPhonetics[option]) : null);
  if(tokens)add('option',`選項：${option}`,option,tokens);
 }
 for(let i=0;i<(q.tokens||[]).length;i++)if(q.tokenTokens?.[i])add('tile',`詞語：${q.tokens[i]}`,q.tokens[i],q.tokenTokens[i]);
 return fields;
}

export function applyFreeCorrections(book:string,mode:string,q:any,corrections:FreeCorrections){
 if(!q?.id)return q;
 const get=(kind:string,text:string)=>corrections[keyFor(book,mode,q.id,kind,text)];
 const apply=(tokens:SentenceToken[],values?:string[])=>values?tokens.map((token,i)=>values[i]!==undefined?{...token,phonetic:values[i]||undefined}:token):tokens;
 const next={...q};
 if(Array.isArray(q.phonetics) && (mode==='card'||mode==='reading'))next.phonetics=get('word',q.word)||q.phonetics;
 if(Array.isArray(q.sentenceTokens))next.sentenceTokens=apply(q.sentenceTokens,get('sentence',q.sentence||''));
 if(Array.isArray(q.promptTokens))next.promptTokens=apply(q.promptTokens,get('prompt',q.prompt||''));
 if(q.optionTokens)next.optionTokens=Object.fromEntries(Object.entries(q.optionTokens).map(([text,tokens])=>[text,apply(tokens as SentenceToken[],get('option',text))]));
 if(q.optionPhonetics)next.optionPhonetics=Object.fromEntries(Object.entries(q.optionPhonetics).map(([text,values])=>[text,get('option',text)||values]));
 if(q.tokenTokens)next.tokenTokens=q.tokenTokens.map((tokens:SentenceToken[],i:number)=>apply(tokens,get('tile',q.tokens[i])));
 return next;
}
