import {books} from './curriculum';
import {normalizeTaskSteps,type TaskStep} from './task-planning';
export type TaskDraft={title:string;opensOn:string;dueOn:string;bookId:string;groupId:string;studentIds:string[];steps:TaskStep[];receipt:{id:string;payload:string}|null;templateId:string;templateVersion:number;templateName:string};
type Storage=Pick<globalThis.Storage,'getItem'|'setItem'|'removeItem'>;
const key=(owner:string)=>'wl_task_draft_v1:'+encodeURIComponent(owner);
function normalize(value:any):TaskDraft|null{
 if(!value||typeof value.title!=='string'||value.title.length>120||typeof value.opensOn!=='string'||(value.dueOn!==undefined&&typeof value.dueOn!=='string')||!books.some(book=>book.id===value.bookId)||!Array.isArray(value.studentIds)||value.studentIds.length>200||value.studentIds.some((id:unknown)=>typeof id!=='string'||id.length>100))return null;
 try{const steps=normalizeTaskSteps(value.steps,true);if(steps.some(step=>step.bookId!==value.bookId))return null;return {title:value.title,opensOn:value.opensOn,dueOn:typeof value.dueOn==='string'?value.dueOn:'',bookId:value.bookId,groupId:typeof value.groupId==='string'?value.groupId:'all',studentIds:[...new Set(value.studentIds)] as string[],steps,receipt:value.receipt&&typeof value.receipt.id==='string'&&typeof value.receipt.payload==='string'?value.receipt:null,templateId:typeof value.templateId==='string'?value.templateId:'',templateVersion:Number.isSafeInteger(value.templateVersion)?value.templateVersion:0,templateName:typeof value.templateName==='string'?value.templateName:''};}catch{return null}
}
export function readTaskDraft(storage:Storage,owner:string):TaskDraft|null{if(!owner)return null;try{const value=JSON.parse(storage.getItem(key(owner))||'null');return value?.owner===owner?normalize(value.draft):null}catch{return null}}
export function writeTaskDraft(storage:Storage,owner:string,draft:TaskDraft){if(!owner)throw Error('無法辨識老師帳號，草稿尚未保存。');const clean=normalize(draft);if(!clean)throw Error('草稿格式不正確，請保留畫面。');storage.setItem(key(owner),JSON.stringify({owner,draft:clean,savedAt:Date.now()}));}
export function clearTaskDraft(storage:Storage,owner:string){if(owner)storage.removeItem(key(owner));}
