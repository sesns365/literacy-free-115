import vocabulary from './lesson-vocabulary.json';
import {getBook,type Lesson,type Word} from './curriculum';

// 各課語詞庫：教材生字語詞表中，除了每個目標字的代表語詞之外，同一課列出的其他語詞。
// 只用來當「聽音配對」的誘答選項，不會變成題目，也不影響前後測。
// 讀音依序取自本站句子讀音詞庫、教育部《重編國語辭典修訂本》或逐字讀音。
type VocabularyEntry={word:string;phonetics:string[]};
const lessonVocabularyMap=vocabulary as Record<string,VocabularyEntry[]>;

export function lessonVocabulary(lessonId:number):VocabularyEntry[]{
 return lessonVocabularyMap[String(lessonId)]||[];
}

/** 聽音配對預設的選項數（老師在練習設定另選的數量仍優先）。 */
export const LISTENING_DEFAULT_CHOICES=4;

type PoolWord=Word&{sentence:string};
/**
 * 誘答選項的來源：先用本課所有語詞（目標語詞＋本課語詞庫），
 * 不足選項數時才從同冊其他課補足；不跨冊、不跨版本。
 */
export function choicePool<T extends PoolWord>(lesson:Lesson,unique:T[],mode:string,choiceCount:number):(T|PoolWord)[]{
 const pool:(T|PoolWord)[]=[...unique];
 if(mode==='listening'){
  for(const entry of lessonVocabulary(lesson.id)){
   if(pool.some(item=>item.word===entry.word))continue;
   pool.push({id:`vocabulary:${lesson.id}:${entry.word}`,char:'',zhuyin:'',meaning:'',word:entry.word,phonetics:entry.phonetics,sentence:''});
  }
 }
 if(pool.length>=choiceCount)return pool;
 for(const word of getBook(lesson.bookId).lessons.flatMap(item=>item.words)){
  if(pool.some(item=>item.word===word.word))continue;
  pool.push({...word,sentence:''});
 }
 return pool;
}
