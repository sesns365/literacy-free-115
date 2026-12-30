// 自由練習版「我的題庫」：題目與例句的修改只存在這台裝置的瀏覽器（localStorage）。
// 與老師後台使用同一套檢查（normalizeActivityDefinitions、validSentence），
// 出題引擎（free-practice-api.ts）在開始練習時讀取這份資料。
import {getBook,getLesson,type Lesson} from './curriculum';
import {defaultActivityDefinitions} from './activity-defaults';
import {ACTIVITY_MODES,normalizeActivityDefinitions,type ActivityDefinition,type ActivityMode} from './practice-activities';
import {annotateSentence,plainSentence} from './sentence-phonetics';
import {validateSentenceSpeech} from './sentence-speech';
import {validSentence} from './sentence-validation';
import {PracticeError} from './practice-error';
import {activityCatalogs} from './activity-catalogs';
import {loadFreeBookData} from './free-book-data';

export const FREE_MATERIALS_KEY='zhuyin-free-materials-v1';
export const FREE_MATERIALS_FILE_KIND='識字語詞研究所-自由練習題庫';
const MAX_BYTES=4_000_000;

type ActivityEntry={version:number;updated:number;questions:ActivityDefinition[]|null};
type SentenceEntry={version:number;updated:number;sentence:string|null;sentenceSpeech:string};
export type FreeMaterials={schema:1;activities:Record<string,ActivityEntry>;sentences:Record<string,SentenceEntry>};
type Storage=Pick<globalThis.Storage,'getItem'|'setItem'>;

export const emptyFreeMaterials=():FreeMaterials=>({schema:1,activities:{},sentences:{}});
const activityKey=(lesson:number,mode:ActivityMode)=>`${lesson}|${mode}`;
const sentenceKey=(lesson:number,word:string)=>`${lesson}|${word}`;
const editableModes:ActivityMode[]=ACTIVITY_MODES.filter(mode=>mode!=="picture");
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const catalogSentences=activityCatalogs.sentences;

function lessonWord(lesson:Lesson,word:string){return lesson.words.find(item=>item.word===word)}

/** 讀出並逐筆檢查；格式不對的資料直接略過，不會讓練習壞掉。 */
export function sanitizeFreeMaterials(value:unknown):FreeMaterials{
 const result=emptyFreeMaterials();
 if(!isRecord(value)||value.schema!==1)return result;
 for(const [key,entry] of Object.entries(isRecord(value.activities)?value.activities:{})){
  const [lessonText,mode]=key.split('|'),lesson=getLesson(Number(lessonText));
  if(!lesson||!editableModes.includes(mode as ActivityMode)||!isRecord(entry))continue;
  const version=Number.isSafeInteger(entry.version)&&(entry.version as number)>0?entry.version as number:1;
  const updated=Number.isFinite(entry.updated)?entry.updated as number:0;
  if(entry.questions===null){result.activities[key]={version,updated,questions:null};continue}
  try{result.activities[key]={version,updated,questions:normalizeActivityDefinitions(mode as ActivityMode,entry.questions)}}catch{}
 }
 for(const [key,entry] of Object.entries(isRecord(value.sentences)?value.sentences:{})){
  const split=key.indexOf('|'),lesson=getLesson(Number(key.slice(0,split))),word=key.slice(split+1);
  if(!lesson||!lessonWord(lesson,word)||!isRecord(entry))continue;
  const version=Number.isSafeInteger(entry.version)&&(entry.version as number)>0?entry.version as number:1;
  const updated=Number.isFinite(entry.updated)?entry.updated as number:0;
  if(entry.sentence===null){result.sentences[key]={version,updated,sentence:null,sentenceSpeech:''};continue}
  try{
   const sentence=validSentence(entry.sentence,word);
   result.sentences[key]={version,updated,sentence,sentenceSpeech:validateSentenceSpeech(typeof entry.sentenceSpeech==='string'?entry.sentenceSpeech:'',word,sentence)};
  }catch{}
 }
 return result;
}

export function readFreeMaterials(storage:Pick<Storage,'getItem'>):FreeMaterials{
 try{return sanitizeFreeMaterials(JSON.parse(storage.getItem(FREE_MATERIALS_KEY)||'null'))}catch{return emptyFreeMaterials()}
}
function writeFreeMaterials(storage:Pick<Storage,'setItem'>,materials:FreeMaterials){
 const data=JSON.stringify(materials);
 if(data.length>MAX_BYTES)throw new PracticeError('這台裝置的題庫空間已滿，請先匯出備份，再恢復部分課次的預設題庫。');
 try{storage.setItem(FREE_MATERIALS_KEY,data)}catch{throw new PracticeError('這台裝置無法儲存題庫（可能是無痕視窗或儲存空間已滿）。')}
}

/** 出題引擎用：本課此模式的自訂題目；undefined 表示沿用預設。 */
export function customActivityDefinitions(materials:FreeMaterials|undefined,lessonId:number,mode:ActivityMode):ActivityDefinition[]|undefined{
 const entry=materials?.activities[activityKey(lessonId,mode)];
 return entry&&entry.questions!==null?entry.questions:undefined;
}
/** 出題引擎用：自訂例句（空字串表示停用）；undefined 表示沿用預設。 */
export function customSentence(materials:FreeMaterials|undefined,lessonId:number,word:string):string|undefined{
 const entry=materials?.sentences[sentenceKey(lessonId,word)];
 return entry&&entry.sentence!==null?entry.sentence:undefined;
}
export function customSentenceSpeech(materials:FreeMaterials|undefined,lessonId:number,word:string):string{
 const entry=materials?.sentences[sentenceKey(lessonId,word)];
 return entry&&entry.sentence!==null?entry.sentenceSpeech:'';
}

export type FreeMaterialSummary={lessonId:number;bookId:string;label:string;modes:ActivityMode[];sentenceWords:string[]};
/** 列出有自訂內容的課次，讓使用者知道哪裡跟預設不同。 */
export function summarizeFreeMaterials(materials:FreeMaterials):FreeMaterialSummary[]{
 const rows=new Map<number,FreeMaterialSummary>();
 const row=(lessonId:number)=>{const lesson=getLesson(lessonId)!;let value=rows.get(lessonId);if(!value){value={lessonId,bookId:lesson.bookId,label:`${getBook(lesson.bookId).label} 第 ${lesson.number} 課 ${lesson.title}`,modes:[],sentenceWords:[]};rows.set(lessonId,value)}return value};
 for(const [key,entry] of Object.entries(materials.activities))if(entry.questions!==null){const [lesson,mode]=key.split('|');row(Number(lesson)).modes.push(mode as ActivityMode)}
 for(const [key,entry] of Object.entries(materials.sentences))if(entry.sentence!==null){const split=key.indexOf('|');row(Number(key.slice(0,split))).sentenceWords.push(key.slice(split+1))}
 return [...rows.values()].sort((a,b)=>a.lessonId-b.lessonId);
}

function lessonWords(materials:FreeMaterials,lesson:Lesson){
 return lesson.words.map(word=>({...word,sentence:customSentence(materials,lesson.id,word.word)??catalogSentences[word.id]??''}));
}
function requireLesson(value:unknown){const lesson=getLesson(Number(value));if(!lesson)throw new PracticeError('請選擇有效課次。');return lesson}
function requireMode(value:unknown){if(!editableModes.includes(value as ActivityMode))throw new PracticeError('請選擇有效的練習模式。');return value as ActivityMode}
function checkVersion(body:any,current:number){
 if(!Number.isSafeInteger(body.version)||body.version<0)throw new PracticeError('請重新載入題目後再修改。');
 if(body.version!==current)throw new PracticeError('題庫已在另一個分頁更新，請重新載入後再修改。',409);
}

/**
 * 與老師後台相同動作名稱的本機 API，讓活動題庫與例句編輯器不必改寫。
 * onChange 在每次儲存後回傳最新資料，讓練習畫面重新出題。
 */
export function createLocalMaterialApi(storage:Storage,onChange?:(materials:FreeMaterials)=>void){
 const activityPacket=(materials:FreeMaterials,lesson:Lesson,mode:ActivityMode)=>{
  const entry=materials.activities[activityKey(lesson.id,mode)];
  return {lesson:lesson.id,mode,version:entry?.version||0,custom:!!entry&&entry.questions!==null,
   questions:entry&&entry.questions!==null?entry.questions:defaultActivityDefinitions(mode,lessonWords(materials,lesson),{meaningLevel:'plain'})};
 };
 const sentencePacket=(materials:FreeMaterials,lesson:Lesson)=>{
  const words=lessonWords(materials,lesson);
  return {...lesson,words:words.map(word=>{
   const entry=materials.sentences[sentenceKey(lesson.id,word.word)];
   return {...word,sentenceVersion:entry?.version||0,sentenceCanRestore:false,sentencePreviousIsDefault:false,sentenceSpeech:customSentenceSpeech(materials,lesson.id,word.word),sentenceTokens:annotateSentence(word.sentence,lesson.words)};
  })};
 };
 const save=(materials:FreeMaterials)=>{writeFreeMaterials(storage,materials);onChange?.(materials)};
 return async (body:any)=>{
  // 編輯器可以切換到其他冊，先確定那一冊的詞表已下載。
  const target=getLesson(Number(body?.lesson));if(target)await loadFreeBookData(target.bookId);
  const materials=readFreeMaterials(storage);
  switch(body?.action){
   case 'activityMaterial':return structuredClone(activityPacket(materials,requireLesson(body.lesson),requireMode(body.mode)));
   case 'saveActivityMaterial':{
    const lesson=requireLesson(body.lesson),mode=requireMode(body.mode),key=activityKey(lesson.id,mode);
    checkVersion(body,materials.activities[key]?.version||0);
    let questions:ActivityDefinition[]|null=null;
    if(body.reset!==true){try{questions=normalizeActivityDefinitions(mode,body.questions)}catch(error){throw new PracticeError((error as Error).message)}}
    materials.activities[key]={version:(materials.activities[key]?.version||0)+1,updated:Date.now(),questions};
    save(materials);
    return structuredClone(activityPacket(materials,lesson,mode));
   }
   case 'practiceMaterial':return structuredClone(sentencePacket(materials,requireLesson(body.lesson)));
   case 'previewPracticeSentence':{
    const lesson=requireLesson(body.lesson);if(!lessonWord(lesson,body.word))throw new PracticeError('請選擇本課的語詞。');
    const sentence=validSentence(body.sentence,body.word);
    return {sentence,sentenceSpeech:validateSentenceSpeech(body.sentenceSpeech,body.word,sentence),tokens:annotateSentence(sentence,lesson.words),automaticTokens:annotateSentence(plainSentence(sentence),lesson.words)};
   }
   case 'savePracticeSentence':{
    const lesson=requireLesson(body.lesson);if(!lessonWord(lesson,body.word))throw new PracticeError('請選擇本課的語詞。');
    const key=sentenceKey(lesson.id,body.word);
    checkVersion(body,materials.sentences[key]?.version||0);
    const version=(materials.sentences[key]?.version||0)+1;
    if(body.reset===true||body.restore===true)materials.sentences[key]={version,updated:Date.now(),sentence:null,sentenceSpeech:''};
    else{const sentence=validSentence(body.sentence,body.word);materials.sentences[key]={version,updated:Date.now(),sentence,sentenceSpeech:validateSentenceSpeech(body.sentenceSpeech||'',body.word,sentence)}}
    save(materials);
    return structuredClone(sentencePacket(materials,lesson));
   }
   case 'previewActivityText':{
    const lesson=requireLesson(body.lesson);
    if(typeof body.text!=='string'||body.text.length>4000||[...plainSentence(body.text)].length>300)throw new PracticeError('活動文字請使用 300 字以內。');
    return {sentence:body.text,tokens:annotateSentence(body.text,lesson.words),automaticTokens:annotateSentence(plainSentence(body.text),lesson.words)};
   }
  }
  throw new PracticeError('自由練習版不支援這項操作。');
 };
}

/** 匯出成檔案內容：只含自訂的部分（恢復預設的項目不匯出）。 */
export function exportFreeMaterials(materials:FreeMaterials){
 const activities=Object.fromEntries(Object.entries(materials.activities).filter(([,entry])=>entry.questions!==null));
 const sentencesOut=Object.fromEntries(Object.entries(materials.sentences).filter(([,entry])=>entry.sentence!==null));
 return JSON.stringify({kind:FREE_MATERIALS_FILE_KIND,exported:new Date().toISOString(),schema:1,activities,sentences:sentencesOut},null,1);
}

export type ImportResult={materials:FreeMaterials;activities:number;sentences:number;skipped:number};
/**
 * 匯入檔案：同一課同一模式（或同一語詞例句）以檔案內容取代，其他自訂內容保留。
 * 每一筆都重新檢查，不合格的略過並計數。
 */
export function importFreeMaterials(current:FreeMaterials,text:string):ImportResult{
 let raw:any;
 try{raw=JSON.parse(text)}catch{throw new PracticeError('這不是題庫備份檔，請選擇從自由練習版匯出的 .json 檔。')}
 if(!isRecord(raw)||raw.kind!==FREE_MATERIALS_FILE_KIND||raw.schema!==1)throw new PracticeError('這不是題庫備份檔，請選擇從自由練習版匯出的 .json 檔。');
 const incoming=sanitizeFreeMaterials(raw);
 const total=Object.keys(isRecord(raw.activities)?raw.activities:{}).length+Object.keys(isRecord(raw.sentences)?raw.sentences:{}).length;
 const next:FreeMaterials=structuredClone(current);
 let activities=0,sentencesCount=0;
 for(const [key,entry] of Object.entries(incoming.activities)){if(entry.questions===null)continue;next.activities[key]={version:(next.activities[key]?.version||0)+1,updated:Date.now(),questions:entry.questions};activities++}
 for(const [key,entry] of Object.entries(incoming.sentences)){if(entry.sentence===null)continue;next.sentences[key]={version:(next.sentences[key]?.version||0)+1,updated:Date.now(),sentence:entry.sentence,sentenceSpeech:entry.sentenceSpeech};sentencesCount++}
 return {materials:next,activities,sentences:sentencesCount,skipped:Math.max(0,total-activities-sentencesCount)};
}
export function saveImportedFreeMaterials(storage:Pick<Storage,'setItem'>,materials:FreeMaterials){writeFreeMaterials(storage,materials)}
export function clearFreeMaterials(storage:Pick<Storage,'setItem'>){writeFreeMaterials(storage,emptyFreeMaterials())}
