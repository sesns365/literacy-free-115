import {books,getBook} from './curriculum';
export const PRACTICE_MODES=['listening','card','reading','sentence','shape','category','ordering','picture','meaning','relation'] as const;
export type PracticeMode=typeof PRACTICE_MODES[number];
// Keep historical picture records and tasks readable while hiding new selection.
export const SELECTABLE_PRACTICE_MODES:PracticeMode[]=PRACTICE_MODES.filter(mode=>mode!=='picture');
export const practiceLabels:Record<PracticeMode,string>={listening:'聽音配對',card:'字卡配對',reading:'語詞朗讀',sentence:'句子選字',shape:'形近字辨識',category:'語詞分類',ordering:'詞語排序造句',picture:'圖詞配對',meaning:'詞義配對',relation:'同反義詞配對'};
export type PracticeModeGroup={id:'all'|'foundation'|'recognition'|'understanding';label:string;modes:PracticeMode[]};
/** Student-facing filters keep the ten available modes findable without changing teacher settings. */
export const PRACTICE_MODE_GROUPS:PracticeModeGroup[]=[
 {id:'all',label:'全部模式',modes:[...SELECTABLE_PRACTICE_MODES]},
 {id:'foundation',label:'推薦練習',modes:['listening','card','reading']},
 {id:'recognition',label:'字形與句子',modes:['sentence','shape','category']},
 {id:'understanding',label:'詞語理解',modes:['ordering','meaning','relation']},
];
export const PRACTICE_QUESTION_COUNTS=[3,5,10,15,0] as const;
export const PRACTICE_CHOICE_COUNTS=[2,3,4] as const;
export const PRACTICE_FONT_OPTIONS={system:'系統黑體',kai:'標楷體',iansui:'芫荽',iansuiZhuyin:'芫荽注音體',serif:'思源宋體／明體'} as const;
export type PracticeFont=keyof typeof PRACTICE_FONT_OPTIONS;
export const PRACTICE_MEANING_LEVEL_OPTIONS={standard:'一般解釋',plain:'白話解釋'} as const;
export type PracticeMeaningLevel=keyof typeof PRACTICE_MEANING_LEVEL_OPTIONS;
export const DEFAULT_PRACTICE={listening:true,card:true,reading:true,sentence:true,shape:true,category:true,ordering:true,picture:true,meaning:true,relation:true,activityRead:true,questionCount:0,choiceCount:4,speechRate:.9,speechVoiceURI:'',speechVoiceName:'',speechVoiceLang:'',cardFeedback:true,cardReadAnswer:true,voiceShowPinyin:true,sentenceRead:true,sentenceAutoRead:true,sentenceShowPinyin:false,categoryShowPinyin:false,orderingShowPinyin:false,pictureShowPinyin:false,meaningShowPinyin:false,relationShowPinyin:false,meaningLevel:'standard' as PracticeMeaningLevel,saveEachQuestion:true,practiceFont:'system' as PracticeFont,interfaceScale:'standard' as 'standard'|'large',highContrast:false,readingMethod:'either' as 'recognition'|'teacher'|'either',retryAfterWrong:false,tapToAnswer:false,hideScore:false,rewardStickers:false,lessonAccess:{} as Record<string,number[]>};
export type PracticeSettings=typeof DEFAULT_PRACTICE;
export type PracticePatch=Partial<PracticeSettings>;
export type PracticeSupportPreset={id:string;label:string;description:string;patch:PracticePatch};
export const PRACTICE_SUPPORT_PRESETS:PracticeSupportPreset[]=[
 {id:'phonetic',label:'注音提示',description:'各練習模式顯示注音，方便先建立音形連結。',patch:{voiceShowPinyin:true,sentenceShowPinyin:true,categoryShowPinyin:true,orderingShowPinyin:true,pictureShowPinyin:true,meaningShowPinyin:true,relationShowPinyin:true}},
 {id:'read-aloud',label:'報讀支持',description:'保留手動報讀，句子不自動播放，讓學生自行控制。',patch:{sentenceRead:true,sentenceAutoRead:false,activityRead:true,cardReadAnswer:true}},
 {id:'large-contrast',label:'大字高對比',description:'放大學生介面並提高文字、按鈕與回饋辨識度。',patch:{interfaceScale:'large',highContrast:true}},
 {id:'low-load',label:'低負荷練習',description:'每次 3 題、2 個選項、使用大字級與白話解釋；維持一般色彩。',patch:{questionCount:3,choiceCount:2,saveEachQuestion:true,interfaceScale:'large',highContrast:false,meaningLevel:'plain',voiceShowPinyin:true,sentenceShowPinyin:true,sentenceAutoRead:false}},
 {id:'review',label:'複習模式',description:'每次 5 題、3 個選項，保留回饋與報讀，適合已學內容再練。',patch:{questionCount:5,choiceCount:3,saveEachQuestion:true,cardFeedback:true,cardReadAnswer:true,activityRead:true,sentenceRead:true,sentenceAutoRead:false}},
 // 依學生需求組合的支持範本（只填入待儲存設定，不會自動套用）
 {id:'need-literacy',label:'識字困難',description:'注音、報讀、白話解釋；答錯可再試一次，每次 5 題。',patch:{questionCount:5,voiceShowPinyin:true,sentenceShowPinyin:true,categoryShowPinyin:true,orderingShowPinyin:true,meaningShowPinyin:true,relationShowPinyin:true,sentenceRead:true,sentenceAutoRead:false,activityRead:true,cardReadAnswer:true,meaningLevel:'plain',retryAfterWrong:true}},
 {id:'need-attention',label:'注意力需求',description:'每次 3 題、3 個選項，保留確認步驟，完成給貼紙。',patch:{questionCount:3,choiceCount:3,tapToAnswer:false,rewardStickers:true,saveEachQuestion:true}},
 {id:'need-vision',label:'低視力',description:'大字級、高對比，搭配報讀。',patch:{interfaceScale:'large',highContrast:true,sentenceRead:true,activityRead:true,cardReadAnswer:true}},
 {id:'need-cognitive',label:'認知負荷高',description:'每次 3 題、2 個選項、大字、白話解釋；點選即作答、答錯再試、隱藏分數、給貼紙。',patch:{questionCount:3,choiceCount:2,interfaceScale:'large',meaningLevel:'plain',voiceShowPinyin:true,sentenceShowPinyin:true,sentenceAutoRead:false,tapToAnswer:true,retryAfterWrong:true,hideScore:true,rewardStickers:true,saveEachQuestion:true}},
 {id:'assessment',label:'評量模式',description:'每次 15 題、4 個選項，使用一般解釋並關閉注音與答後提示；不會更動開放模式。',patch:{questionCount:15,choiceCount:4,saveEachQuestion:true,cardFeedback:false,cardReadAnswer:false,activityRead:false,voiceShowPinyin:false,sentenceRead:false,sentenceAutoRead:false,sentenceShowPinyin:false,categoryShowPinyin:false,orderingShowPinyin:false,pictureShowPinyin:false,meaningShowPinyin:false,relationShowPinyin:false,meaningLevel:'standard',interfaceScale:'standard',highContrast:false,retryAfterWrong:false,tapToAnswer:false}},
];
// Missing auto-read in an older saved run retains the previous sentence behavior.
export function sentenceAutoSpeechEnabled(settings:PracticePatch){return settings.sentenceRead===true&&settings.sentenceAutoRead!==false;}
export function practiceInheritanceSources(group:PracticePatch={}){
 return {fields:Object.fromEntries(Object.keys(DEFAULT_PRACTICE).filter(k=>k!=='lessonAccess').map(k=>[k,Object.hasOwn(group,k)?'group':'class'])),lessons:Object.fromEntries(Object.keys(group.lessonAccess||{}).map(id=>[id,'group']))};
}
export function validatePractice(value:unknown):PracticePatch{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('練習設定格式不正確。');
 const out:Record<string,unknown>={};
 for(const [key,v] of Object.entries(value)){
  if(!Object.hasOwn(DEFAULT_PRACTICE,key))throw Error('含有不支援的練習設定。');
  if(key==='lessonAccess'){
   if(!v||typeof v!=='object'||Array.isArray(v))throw Error('開放課次格式不正確。');
   const map:Record<string,number[]>={};for(const [id,ids] of Object.entries(v)){
    const book=books.find(b=>b.id===id);if(!book||!Array.isArray(ids)||ids.length>book.lessons.length||ids.some(n=>!book.lessons.some(l=>l.id===n)))throw Error('請選擇本版本的有效課次。');
    map[id]=book.lessons.map(l=>l.id).filter(n=>ids.includes(n));
   }out[key]=map;
  }else if(key==='questionCount'){if(typeof v!=='number'||!PRACTICE_QUESTION_COUNTS.includes(v as any))throw Error('每次題量請選擇 3、5、10、15 題或全部。');out[key]=v;
  }else if(key==='choiceCount'){if(typeof v!=='number'||!PRACTICE_CHOICE_COUNTS.includes(v as any))throw Error('選項數請選擇 2、3 或 4 個。');out[key]=v;
  }else if(key==='readingMethod'){if(!['recognition','teacher','either'].includes(v as string))throw Error('請選擇語音辨識、教師聽讀或兩者皆可。');out[key]=v;
  }else if(key==='meaningLevel'){if(!Object.hasOwn(PRACTICE_MEANING_LEVEL_OPTIONS,v as string))throw Error('請選擇一般解釋或白話解釋。');out[key]=v;
  }else if(key==='speechRate'){if(typeof v!=='number'||!Number.isFinite(v)||v<.5||v>1.2)throw Error('報讀速度須介於 0.5 至 1.2。');out[key]=v;
  }else if(key==='practiceFont'){if(typeof v!=='string'||!Object.hasOwn(PRACTICE_FONT_OPTIONS,v))throw Error('請選擇有效的練習字體。');out[key]=v;
  }else if(key==='interfaceScale'){if(v!=='standard'&&v!=='large')throw Error('請選擇有效的學生畫面字級。');out[key]=v;
  }else if(key.startsWith('speechVoice')){if(typeof v!=='string'||v.length>300)throw Error('語音設定格式不正確。');out[key]=v;
  }else{if(typeof v!=='boolean')throw Error('請選擇開啟或關閉。');out[key]=v;}
 }
 return out as PracticePatch;
}
export function mergePractice(...patches:PracticePatch[]):PracticeSettings{return patches.reduce<PracticeSettings>((acc,p)=>({...acc,...p,lessonAccess:{...acc.lessonAccess,...p.lessonAccess}}),{...DEFAULT_PRACTICE,lessonAccess:{}});}
export function practiceLessons(settings:PracticeSettings,bookId:string){const book=getBook(bookId),ids=settings.lessonAccess[book.id];return book.lessons.filter(l=>!ids||ids.includes(l.id));}
