import {getBook,shuffle,type Lesson} from './curriculum';
import {buildActivityQuestions,isActivityMode,type ActivityDefinition} from './practice-activities';
import {annotateActivityQuestions} from './activity-annotations';
import {practiceLabels,type PracticeMode} from './practice-settings';
import {annotateSentence} from './sentence-phonetics';
import {paperFormat,formatWorksheet,type PaperFormat} from './paper-format';
import {getPracticePicture} from './picture-catalog';
import {PracticeError} from './practice-error';
import {plainSentence} from './sentence-text';
import type {PaperQuestion,PaperWorksheetPacket} from './paper-print';
type PaperLesson=Omit<Lesson,'words'>&{words:(Lesson['words'][number]&{sentence:string;sentenceSpeech?:string})[]};
export const PAPER_LIMITS=[3,5,10,15,'all'] as const;
export type PaperLimit=number|'all';

export function buildPaperWorksheet(material:PaperLesson,mode:PracticeMode,limit:PaperLimit,showZhuyin:boolean,definitions:ActivityDefinition[]=[],format:PaperFormat=paperFormat()):PaperWorksheetPacket{
 const annotate=(text:string)=>annotateSentence(text,material.words),unique=material.words.filter((word,index,words)=>words.findIndex(other=>other.word===word.word)===index);
 let questions:PaperQuestion[]=[];
 if(isActivityMode(mode))questions=annotateActivityQuestions(buildActivityQuestions(mode,definitions),material.words).map(q=>({id:q.id,prompt:q.promptTokens,phonetics:[],options:q.options.map(text=>({text,tokens:q.optionTokens[text],...(q.optionWords?.[text]?{example:q.optionWordTokens[text]}:{})})),tiles:q.tokenTokens,answer:q.answer,acceptedAnswers:q.acceptedAnswers,explanation:q.explanation,speechText:q.promptSpeech,word:q.word,...(q.relationType?{relationType:q.relationType}:{}),...(q.imageId?(()=>{const image=getPracticePicture(q.imageId);return image?{image:{src:image.pngSrc,alt:image.alt,width:image.width,height:image.height}}:{}})():{})}));
 else questions=unique.filter(word=>mode!=='sentence'||word.sentence.includes('[  ]')).map(word=>{
  const options=mode==='reading'?[]:shuffle([word,...shuffle(unique.filter(other=>other.word!==word.word&&(!['listening','card'].includes(mode)||other.phonetics.join(' ')!==word.phonetics.join(' ')))).slice(0,3)]);
  return {id:word.id,prompt:mode==='listening'||mode==='card'?[]:annotate(mode==='sentence'?word.sentence:word.word),phonetics:[...word.phonetics],options:options.map(option=>({text:option.word,tokens:annotate(option.word)})),tiles:[],answer:word.word,acceptedAnswers:[word.word],explanation:word.meaning,speechText:word.speechText||word.word,word:word.word,...(mode==='sentence'?{sentenceSpeech:(word.sentenceSpeech||plainSentence(word.sentence)).replace('[  ]','空格')}:{})};
 });
 if(!questions.length)throw new PracticeError(`本課沒有可輸出的${practiceLabels[mode]}題目，請先在教材編輯區補題。`);
 if(mode!=='reading'&&mode!=='ordering'&&questions.some(question=>question.options.length<2))throw new PracticeError('本課可用的不同語詞不足，請先補充題目再製作學習單。');
 const availableCount=questions.length;
 questions=shuffle(questions).slice(0,limit==='all'?questions.length:limit);
 return formatWorksheet({lesson:{id:material.id,number:material.number,title:material.title},bookLabel:getBook(material.bookId).label,mode,modeLabel:practiceLabels[mode],showZhuyin,availableCount,generatedAt:Date.now(),questions},format);
}

