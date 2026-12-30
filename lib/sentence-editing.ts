import {normalizeSentencePhonetic,plainSentence,sentenceTextTokens,type SentenceToken} from './sentence-text';

export type SentencePhoneticEdit={index:number;phonetic:string|null};
const isHan=(text:string)=>/^\p{Script=Han}$/u.test(text);
function serialize(tokens:SentenceToken[]){return tokens.map(t=>t.blank?'[  ]':t.text+(t.phonetic?'|'+t.phonetic:'')).join('');}

/** Edit occurrences, not global characters: two instances of 長 may read differently. */
export function editSentencePhonetics(sentence:string,edits:SentencePhoneticEdit[]):string {
 const tokens=sentenceTextTokens(sentence),seen=new Set<number>();
 if(!Array.isArray(edits))throw Error('注音修改格式不正確。');
 for(const edit of edits){
  if(!edit||!Number.isInteger(edit.index)||edit.index<0||edit.index>=tokens.length||seen.has(edit.index))throw Error('請選擇有效且不重複的字。');
  seen.add(edit.index);const token=tokens[edit.index];
  if(token.blank||!isHan(token.text))throw Error('只能修改國字注音，空格與標點不需設定。');
  if(edit.phonetic===null){delete token.phonetic;continue;}
  const phonetic=typeof edit.phonetic==='string'?normalizeSentencePhonetic(edit.phonetic):null;
  if(!phonetic)throw Error(`「${token.text}」的注音格式不正確。`);
  token.phonetic=phonetic;
 }
 return serialize(tokens);
}

/** Keep corrections outside the changed text range; never attach an old correction to a new character. */
export function replaceSentenceText(source:string,newPlain:string):string {
 const previous=sentenceTextTokens(source),next=sentenceTextTokens(plainSentence(newPlain));
 let first=0;while(first<previous.length&&first<next.length&&previous[first].text===next[first].text){next[first]={...previous[first]};first++;}
 let oldEnd=previous.length-1,newEnd=next.length-1;
 while(oldEnd>=first&&newEnd>=first&&previous[oldEnd].text===next[newEnd].text){next[newEnd]={...previous[oldEnd]};oldEnd--;newEnd--;}
 return serialize(next);
}
