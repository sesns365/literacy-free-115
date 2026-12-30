'use client';
import {Zhuyin} from './word-prompt';
import {plainSentence} from '@/lib/sentence-text';
type Token={text:string;phonetic?:string;blank?:boolean};
function AnnotatedCharacter({text,phonetic}:{text:string;phonetic?:string}){
 return phonetic?<span className="sentence-token"><span>{text}</span><span aria-hidden="true"><Zhuyin value={phonetic}/></span></span>:<span>{text}</span>;
}
export function SentenceText({sentence,tokens,showZhuyin}:{sentence:string;tokens?:Token[];showZhuyin:boolean}){
 const text=plainSentence(sentence);
 const parts=showZhuyin&&tokens?tokens:text.split(/(\[  \])/).filter(Boolean).map(text=>({text,blank:text==='[  ]'}));
 return <p className={'sentence-text'+(showZhuyin?' sentence-annotated':'')} aria-label={text.replace('[  ]','空格')}>{parts.map((token:Token,i)=>token.blank?<span key={i} className="sentence-blank">＿＿</span>:<AnnotatedCharacter key={i} text={token.text} phonetic={showZhuyin?token.phonetic:undefined}/>)}</p>;
}
export function PracticeOption({word,phonetics,showZhuyin}:{word:string;phonetics?:string[];showZhuyin:boolean}){
 return showZhuyin&&phonetics?<span className="sentence-option" aria-label={word}>{[...word].map((text,i)=><AnnotatedCharacter key={i} text={text} phonetic={phonetics[i]}/>)}</span>:<>{word}</>;
}
