/** Local drafts are partitioned by signed-in teacher and exact editor context. */
export type TeacherLocalDraft<T>={schema:1;updated:number;baseVersion:number;draft:T};
const prefix='word-lab:teacher-draft:v1:';
function key(owner:string,context:string){return prefix+encodeURIComponent(owner)+':'+encodeURIComponent(context)}
export function readTeacherLocalDraft<T>(owner:string|undefined,context:string):TeacherLocalDraft<T>|null{
 if(!owner||typeof window==='undefined')return null;
 try{const raw=window.localStorage.getItem(key(owner,context));if(!raw)return null;const value=JSON.parse(raw);if(value?.schema!==1||!Number.isSafeInteger(value.baseVersion)||value.baseVersion<0||!Number.isFinite(value.updated)||!Object.hasOwn(value,'draft'))return null;return value}catch{return null}
}
export function writeTeacherLocalDraft<T>(owner:string|undefined,context:string,baseVersion:number,draft:T):boolean{
 if(!owner||typeof window==='undefined')return false;
 try{const data=JSON.stringify({schema:1,updated:Date.now(),baseVersion,draft});if(data.length>1500000)return false;window.localStorage.setItem(key(owner,context),data);return true}catch{return false}
}
export function removeTeacherLocalDraft(owner:string|undefined,context:string):void{
 if(!owner||typeof window==='undefined')return;
 try{window.localStorage.removeItem(key(owner,context))}catch{}
}
