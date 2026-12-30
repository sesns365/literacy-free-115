// Only a student's confirmed answer is retained here. Draft choices and the
// question's correct answer never belong in this tab-scoped recovery slot.
export type PracticePendingPayload = Readonly<{
 id:string;index:number;questionId:string;
 answer?:string;outcome?:'matched'|'skipped';order?:readonly number[];
}>;
export type PracticePending = Readonly<{
 version:1;studentId:string;confirmedAt:number;payload:PracticePendingPayload;
}>;
export type PracticePendingResult = {ok:boolean;pending:PracticePending|null;error?:string};
export type PracticePendingOptions = {storage?:Pick<Storage,'getItem'|'setItem'|'removeItem'>|null;now?:number};
export type PracticePendingReconciliation = {status:'pending'|'saved'|'mismatch';reason?:string};
export const PRACTICE_PENDING_TTL_MS=7*24*60*60*1000;
const PREFIX='zhuyin-word-lab:practice-pending:v1:',MAX_BYTES=16000,MAX_QUESTIONS=200,MAX_ORDER=80,MAX_TEXT=2000;
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const id=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=200&&!/[\u0000-\u001f\u007f]/.test(value);
const text=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=MAX_TEXT;
const samePayload=(a:PracticePendingPayload,b:PracticePendingPayload)=>JSON.stringify(a)===JSON.stringify(b);
const key=(studentId:string)=>PREFIX+encodeURIComponent(studentId);
const failure=(error:string,pending:PracticePending|null=null):PracticePendingResult=>({ok:false,pending,error});
const success=(pending:PracticePending|null):PracticePendingResult=>({ok:true,pending});
function storageFor(options:PracticePendingOptions){
 if(options.storage!==undefined)return options.storage;
 try{return typeof window==='undefined'?null:window.sessionStorage;}catch{return null;}
}
function clock(options:PracticePendingOptions){return options.now??Date.now();}
function normalizePayload(value:unknown):PracticePendingPayload|null{
 if(!record(value)||Object.keys(value).some(k=>!['id','index','questionId','answer','outcome','order'].includes(k)))return null;
 if(!id(value.id)||!id(value.questionId)||!Number.isInteger(value.index)||Number(value.index)<0||Number(value.index)>=MAX_QUESTIONS)return null;
 const variants=['answer','outcome','order'].filter(k=>Object.hasOwn(value,k));
 if(variants.length!==1)return null;
 const core={id:value.id,index:Number(value.index),questionId:value.questionId};
 if(variants[0]==='answer')return text(value.answer)?Object.freeze({...core,answer:value.answer}):null;
 if(variants[0]==='outcome')return value.outcome==='matched'||value.outcome==='skipped'?Object.freeze({...core,outcome:value.outcome}):null;
 const order=value.order;
 if(!Array.isArray(order)||!order.length||order.length>MAX_ORDER||order.some(i=>!Number.isInteger(i)||i<0||i>=order.length)||new Set(order).size!==order.length)return null;
 return Object.freeze({...core,order:Object.freeze([...order])});
}
function normalizePending(value:unknown,studentId:string,now:number):PracticePending|null{
 if(!record(value)||Object.keys(value).some(k=>!['version','studentId','confirmedAt','payload'].includes(k))||value.version!==1||value.studentId!==studentId)return null;
 if(!Number.isSafeInteger(value.confirmedAt)||Number(value.confirmedAt)<0||!Number.isFinite(now)||Number(value.confirmedAt)>now+5*60*1000||now-Number(value.confirmedAt)>PRACTICE_PENDING_TTL_MS)return null;
 const payload=normalizePayload(value.payload);
 return payload?Object.freeze({version:1,studentId,confirmedAt:Number(value.confirmedAt),payload}):null;
}

/** Reading a slot never scans or returns any other student's retained answer. */
export function loadPracticePending(studentId:string,options:PracticePendingOptions={}):PracticePendingResult{
 if(!id(studentId))return failure('登入身分不正確，無法讀取本機待確認答案。');
 const storage=storageFor(options);if(!storage)return failure('此裝置無法使用暫存，重新整理後無法保留尚未儲存的答案。');
 try{
  const raw=storage.getItem(key(studentId));if(raw===null)return success(null);
  let pending:PracticePending|null=null;
  if(raw.length<=MAX_BYTES){try{pending=normalizePending(JSON.parse(raw),studentId,clock(options));}catch{/* Invalid data is discarded below. */}}
  if(pending)return success(pending);
  storage.removeItem(key(studentId));
  return failure('本機待確認答案已過期或資料不完整，已清除；請重新載入伺服器進度。');
 }catch{return failure('無法讀取或清除本機暫存，請保留目前畫面並重新儲存答案。');}
}

/** Call once after confirmation and before sending the exact payload to the API. */
export function savePracticePending(studentId:string,value:unknown,options:PracticePendingOptions={}):PracticePendingResult{
 const payload=normalizePayload(value),now=clock(options);
 if(!id(studentId)||!payload||!Number.isSafeInteger(now)||now<0)return failure('待確認答案格式不正確，無法暫存。');
 const storage=storageFor(options);if(!storage)return failure('此裝置無法使用暫存，重新整理後無法保留尚未儲存的答案。');
 const previous=loadPracticePending(studentId,{...options,storage});
 if(!previous.ok)return previous;
 if(previous.pending){
  if(samePayload(previous.pending.payload,payload))return previous;
  return failure('還有一題尚未確認是否儲存，請先恢復該次練習。',previous.pending);
 }
 const pending:PracticePending=Object.freeze({version:1,studentId,confirmedAt:now,payload});
 const raw=JSON.stringify(pending);if(raw.length>MAX_BYTES)return failure('待確認答案過長，無法暫存。');
 try{
  storage.setItem(key(studentId),raw);
  if(storage.getItem(key(studentId))!==raw)return failure('裝置未保留暫存，請保留目前畫面並重新儲存答案。');
  return success(pending);
 }catch{return failure('裝置暫存空間不足或無法使用，重新整理後無法保留尚未儲存的答案。');}
}

/** A delayed response must not remove a more recent confirmed answer. */
export function clearPracticePending(studentId:string,expectedPayload?:PracticePendingPayload,options:PracticePendingOptions={}):PracticePendingResult{
 const current=loadPracticePending(studentId,options);if(!current.ok||!current.pending)return current;
 if(expectedPayload){const expected=normalizePayload(expectedPayload);if(!expected||!samePayload(current.pending.payload,expected))return failure('本機待確認答案已變更，已保留較新的答案。',current.pending);}
 const storage=storageFor(options);if(!storage)return failure('目前無法清除本機暫存。',current.pending);
 try{storage.removeItem(key(studentId));if(storage.getItem(key(studentId))!==null)return failure('目前無法清除本機暫存。',current.pending);return success(null);}catch{return failure('目前無法清除本機暫存。',current.pending);}
}

/**
 * Compare against the immutable, authenticated server snapshot before any retry.
 * Ordering uses the same canonical selected text as server grading; identical
 * tiles can have distinct index vectors that produce the same recorded answer.
 * This is validation/reconciliation, not authentication of browser storage.
 */
export function reconcilePracticePending(pending:PracticePending,serverRun:unknown):PracticePendingReconciliation{
 const mismatch=(reason:string):PracticePendingReconciliation=>({status:'mismatch',reason});
 const payload=normalizePayload(pending?.payload);
 if(!payload||!id(pending.studentId)||!record(serverRun)||serverRun.studentId!==pending.studentId||serverRun.id!==payload.id)return mismatch('登入身分或練習紀錄不同，不能重送這份答案。');
 const questions=serverRun.questions,saved=serverRun.savedAnswers,progress=serverRun.progress;
 if(!Array.isArray(questions)||!questions.length||questions.length>MAX_QUESTIONS||!Array.isArray(saved)||!record(progress)||!Number.isInteger(progress.answered)||progress.answered!==saved.length||saved.length>questions.length||!['active','completed','stopped'].includes(String(progress.status)))return mismatch('伺服器進度不完整，請重新載入後確認。');
 if((progress.status==='completed'&&saved.length!==questions.length)||(progress.status==='active'&&saved.length===questions.length))return mismatch('伺服器進度不一致，請重新載入後確認。');
 if(saved.some((answer,i)=>!record(answer)||!record(questions[i])||!id(questions[i].id)||answer.questionId!==questions[i].id))return mismatch('伺服器題目順序已變更，不能重送這份答案。');
 const q=questions[payload.index];
 if(!record(q)||q.id!==payload.questionId||!text(q.word))return mismatch('題目內容已變更，不能重送這份答案。');
 let expected:{questionId:string;word:string;selected?:string;outcome?:string;correct?:boolean};
 if(serverRun.mode==='reading'){
  if(!payload.outcome)return mismatch('朗讀結果格式不一致，不能重送這份答案。');
  expected={questionId:payload.questionId,word:q.word,outcome:payload.outcome};
 }else if(serverRun.mode==='ordering'){
  const tokens=q.tokens;
  if(!payload.order||!Array.isArray(tokens)||tokens.length!==payload.order.length||!tokens.every(text))return mismatch('詞語排列內容已變更，不能重送這份答案。');
  const selected=payload.order.map(i=>tokens[i]).join('');
  const accepted=Array.isArray(q.acceptedAnswers)?q.acceptedAnswers:[q.answer];
  if(!accepted.length||!accepted.every(text))return mismatch('詞語排列內容不完整，請重新載入。');
  expected={questionId:payload.questionId,word:q.word,selected,correct:accepted.includes(selected)};
 }else{
  if(!['listening','card','sentence','shape','category','picture','meaning','relation'].includes(String(serverRun.mode))||!payload.answer||!Array.isArray(q.options)||!q.options.includes(payload.answer))return mismatch('選項內容已變更，不能重送這份答案。');
  expected={questionId:payload.questionId,word:q.word,selected:payload.answer,correct:payload.answer===(q.answer??q.word)};
 }
 if(payload.index>saved.length)return mismatch('這份答案不是目前題目，不能跳題重送。');
 if(payload.index===saved.length)return progress.status==='active'?{status:'pending'}:mismatch('這次練習已結束，不能再送出答案。');
 const stored=saved[payload.index];
 return Object.entries(expected).every(([field,value])=>stored[field]===value)?{status:'saved'}:mismatch('這題已有不同的儲存結果，已保留伺服器答案，不能覆寫。');
}
