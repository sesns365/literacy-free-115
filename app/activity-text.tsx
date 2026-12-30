'use client';
import type {SentenceToken} from '@/lib/sentence-text';
import {plainSentence,sentenceTextTokens} from '@/lib/sentence-text';
import {Zhuyin} from './word-prompt';
import './activity-text.css';

/** Inline so annotated choices and movable tiles remain valid button content. */
export function ActivityText({text,tokens,showZhuyin=false,shapeBlank=false}:{text:string;tokens?:SentenceToken[];showZhuyin?:boolean;shapeBlank?:boolean}){
 if(!showZhuyin&&!shapeBlank)return <>{plainSentence(text)}</>;
 return <span className="activity-annotated-text" aria-label={plainSentence(text).replaceAll('□','空格')}>{(showZhuyin?(tokens||sentenceTextTokens(text)):sentenceTextTokens(plainSentence(text))).map((token,index)=>shapeBlank&&token.text==='□'?<span className="shape-blank" aria-hidden="true" key={index}>（　）</span>:token.blank?<span className="sentence-blank" key={index}>□</span>:showZhuyin&&token.phonetic?<span className="sentence-token" key={index}><span>{token.text}</span><span aria-hidden="true"><Zhuyin value={token.phonetic}/></span></span>:<span key={index}>{token.text}</span>)}</span>;
}
