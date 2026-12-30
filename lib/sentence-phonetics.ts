// Server-side sentence annotation. Client renderers import sentence-text instead
// so this dictionary never needs to be included in a browser bundle.
import lexicon from './sentence-lexicon.json';
import {normalizeSentencePhonetic,sentenceTextTokens,type SentenceToken} from './sentence-text';
export {plainSentence,type SentenceToken} from './sentence-text';

type PreferredWord={word:string;phonetics:string[]};
type Phrase={characters:string[];phonetics:string[]};
type PhraseIndex=Map<string,Phrase[]>;

function indexWords(words:PreferredWord[]):PhraseIndex {
 const index:PhraseIndex=new Map();
 for(const {word,phonetics} of words){
  const characters=Array.from(word),normalized=phonetics.map(normalizeSentencePhonetic);
  if(!characters.length||characters.length!==normalized.length||normalized.some(p=>p===null)||characters.some(c=>!/^\p{Script=Han}$/u.test(c)))continue;
  const group=index.get(characters[0])||[];
  // Prefer the first resolved entry if the lesson repeats a word for target chars.
  if(!group.some(p=>p.characters.join('')===word))group.push({characters,phonetics:normalized as string[]});
  index.set(characters[0],group);
 }
 for(const group of index.values())group.sort((a,b)=>b.characters.length-a.characters.length);
 return index;
}

const dictionary=indexWords(Object.entries(lexicon.words).map(([word,phonetics])=>({word,phonetics:phonetics.split(' ')})));
const characters=lexicon.characters as Record<string,string>;

function matchPhrase(index:PhraseIndex,tokens:SentenceToken[],start:number):Phrase|undefined {
 return index.get(tokens[start].text)?.find(phrase=>phrase.characters.every((char,offset)=>{
  const token=tokens[start+offset];
  // Annotation runs on the visible text before per-character corrections apply.
  return token&&!token.blank&&!token.phonetic&&token.text===char;
 }));
}

/**
 * Resolve Taiwan zhuyin one Unicode character at a time. Precedence is explicit
 * 字|ㄗˋ correction → resolved lesson word → longest dictionary phrase → common
 * character reading. Punctuation and unknown characters remain visible without
 * invented pronunciation. The answer placeholder has no answer or phonetic data.
 */
export function annotateSentence(sentence:string,preferredWords:PreferredWord[]=[]):SentenceToken[] {
 const tokens=sentenceTextTokens(sentence),preferred=indexWords(preferredWords);
 const corrections=tokens.map(token=>token.phonetic);
 // Resolve complete phrases first, so editing one character does not change
 // its neighbours' automatic readings (for example the different uses of 長).
 for(const token of tokens)delete token.phonetic;
 for(let i=0;i<tokens.length;){
  const token=tokens[i];
  if(token.blank||token.phonetic){i++;continue;}
  const phrase=matchPhrase(preferred,tokens,i)||matchPhrase(dictionary,tokens,i);
  if(phrase){
   phrase.phonetics.forEach((phonetic,offset)=>{tokens[i+offset].phonetic=phonetic;});
   i+=phrase.characters.length;
  }else{
   if(characters[token.text])token.phonetic=characters[token.text];
   i++;
  }
 }
 return tokens.map((token,index)=>corrections[index]?{...token,phonetic:corrections[index]}:token);
}
