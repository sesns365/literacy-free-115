/** A visible sentence character, or the single answer placeholder. */
export type SentenceToken = {text:string;phonetic?:string;blank?:boolean};

// An annotation belongs to exactly one Han character. Do not consume following
// words, punctuation, whitespace or malformed annotations while stripping it.
const annotatedCharacter = /([\p{Script=Han}])\|((?:˙[ㄅ-ㄩ]{1,3}|[ㄅ-ㄩ]{1,3}[ˉˊˇˋ˙]?))(?![ㄅ-ㄩˉˊˇˋ˙])/gu;

export function normalizeSentencePhonetic(value:string):string|null {
 const p=value.replace(/\s/gu,'');
 if(!/^(?:˙[ㄅ-ㄩ]{1,3}|[ㄅ-ㄩ]{1,3}[ˉˊˇˋ˙]?)$/u.test(p))return null;
 return p.startsWith('˙')?p.slice(1)+'˙':p.replace('ˉ','');
}

/** Strip valid 字|ㄗˋ corrections for speech/display; preserve all visible text. */
export function plainSentence(sentence:string):string {
 return sentence.replace(annotatedCharacter,'$1');
}

/** Shared parser without the dictionary, safe to import in client components. */
export function sentenceTextTokens(sentence:string):SentenceToken[] {
 const tokens:SentenceToken[]=[];
 let cursor=0;
 const append=(text:string)=>{
  const pieces=text.split('[  ]');
  pieces.forEach((piece,index)=>{
   if(index)tokens.push({text:'[  ]',blank:true});
   for(const char of piece)tokens.push({text:char});
  });
 };
 for(const match of sentence.matchAll(annotatedCharacter)){
  append(sentence.slice(cursor,match.index));
  tokens.push({text:match[1],phonetic:normalizeSentencePhonetic(match[2])!});
  cursor=match.index!+match[0].length;
 }
 append(sentence.slice(cursor));
 return tokens;
}
