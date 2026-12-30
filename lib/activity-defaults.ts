// Server-side curated defaults. No semantic category is inferred from a suffix,
// substring or dictionary gloss; unsupported words remain available for teachers
// to author themselves. The source catalog is never modified by this generator.
import type {Word} from './curriculum';
import {matchingActivityDefaults} from './activity-matching-defaults';
import type {ActivityMode,ActivityDefinition} from './practice-activities';
import categories from './activity-categories.json';
import confusables from './shape-confusables.json';
// 單向的形近字補充（目標字 → 形近字），已逐課檢查不會與課文語詞組成另一個真詞。
import confusablesExtra from './shape-confusables-extra.json';
import lexicon from './sentence-lexicon.json';
import {plainSentence} from './sentence-text';
import {lessonWordClasses,wordClassOptions} from './activity-word-classes';
import {suggestShapeWord,shapeWordPrompt,isShapeDistractorSafe} from './shape-words';
import type {PracticeMeaningLevel} from './practice-settings';

type ActivityWord=Word&{sentence:string};
type Unit={text:string;target?:boolean};
const han=/^\p{Script=Han}$/u;
const sentenceWords=new Set(Object.keys(lexicon.words));
const categoryLabels=Object.keys(categories);
const wordCategories=new Map(Object.entries(categories).flatMap(([category,words])=>words.map(word=>[word,category] as const)));
const shapes=new Map<string,string[]>();
for(const group of confusables){
 const chars=[...new Set(Array.from(group).filter(char=>han.test(char)))];
 for(const char of chars)shapes.set(char,[...new Set([...(shapes.get(char)||[]),...chars.filter(other=>other!==char)])]);
}
for(const [char,others] of Object.entries(confusablesExtra as Record<string,string[]>)){
 shapes.set(char,[...new Set([...(shapes.get(char)||[]),...others.filter(other=>other!==char&&han.test(other))])]);
}
const phrases=new Map<string,string[]>();
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'word'}):null;
for(const word of Object.keys(lexicon.words)){
 const first=Array.from(word)[0],group=phrases.get(first)||[];
 group.push(word);phrases.set(first,group);
}
for(const group of phrases.values())group.sort((a,b)=>Array.from(b).length-Array.from(a).length);

function definition(mode:ActivityMode,word:ActivityWord):ActivityDefinition {
 return {id:`${mode}:${word.id}`,prompt:'',answer:'',options:[],tokens:[],alternatives:[],explanation:'',focusWord:word.word};
}

function categoryOptions(answer:string):string[] {
 // Edible plant parts can belong to either description in everyday language;
 // never present those two labels as competitors in a single question.
 const exclude=new Set([answer]);
 if(answer==='食物與飲料')exclude.add('植物與部位');
 if(answer==='植物與部位')exclude.add('食物與飲料');
 if(answer==='動物')exclude.add('食物與飲料');
 const start=categoryLabels.indexOf(answer),choices:string[]=[];
 for(let offset=1;choices.length<3&&offset<=categoryLabels.length;offset++){
  const candidate=categoryLabels[(start+offset)%categoryLabels.length];
  if(!exclude.has(candidate))choices.push(candidate);
 }
 return [answer,...choices];
}

function lexicalUnits(text:string):Unit[]{
 if(segmenter)return Array.from(segmenter.segment(text),part=>({text:part.segment}));
 const units:Unit[]=[];
 for(let offset=0;offset<text.length;){
  const char=String.fromCodePoint(text.codePointAt(offset)!);
  const word=han.test(char)?phrases.get(char)?.find(candidate=>text.startsWith(candidate,offset)):undefined;
  const value=word||char;
  units.push({text:value});offset+=value.length;
 }
 return units;
}

/** 3–8 contiguous tiles; punctuation stays attached and the target stays whole. */
function orderedTokens(word:ActivityWord):string[]|null {
 const visible=plainSentence(word.sentence),parts=visible.split('[  ]');
 if(parts.length!==2||!word.word)return null;
 const complete=parts[0]+word.word+parts[1];
 if(!complete.trim()||Array.from(complete).length>300)return null;
 const raw=[...lexicalUnits(parts[0]),{text:word.word,target:true},...lexicalUnits(parts[1])];
 const units:Unit[]=[];
 for(const unit of raw){
  // Punctuation/spacing never becomes an isolated tile.
  if(!unit.target&&/^[\p{P}\p{Z}\s]+$/u.test(unit.text)&&units.length)units[units.length-1].text+=unit.text;
  else if(!unit.target&&/^[的地得了著們嗎呢吧啊]$/u.test(unit.text)&&units.length&&!/[\p{P}]\s*$/u.test(units[units.length-1].text))units[units.length-1].text+=unit.text;
  else if(!unit.target&&/^[歲個隻位本張條件棵朵次天年分鐘秒元]$/u.test(unit.text)&&units.length&&/^[一二三四五六七八九十百千萬零兩幾\d]+$/u.test(units[units.length-1].text))units[units.length-1].text+=unit.text;
  else units.push({...unit});
 }
 // Extremely short custom examples may have only one dictionary phrase on a
 // side; split only a non-target phrase to make the minimum of three tiles.
 while(units.length<3){
  const index=units.findIndex(unit=>!unit.target&&Array.from(unit.text).filter(char=>han.test(char)).length>1);
  if(index<0)return null;
  const chars=Array.from(units[index].text);
  units.splice(index,1,{text:chars[0]},{text:chars.slice(1).join('')});
 }
 const total=Array.from(complete).length;
 const count=Math.min(8,units.length,Math.max(3,Math.ceil(total/6)));
 const lengths=units.map(unit=>Array.from(unit.text).length);
 const prefix=[0];for(const length of lengths)prefix.push(prefix[prefix.length-1]+length);
 const pauses=[0];for(const unit of units)pauses.push(pauses[pauses.length-1]+(/[，。！？；：,.!?;:][」』）)\s]*$/u.test(unit.text)?1:0));
 const targetLength=total/count;
 const costs=Array.from({length:count+1},()=>Array(units.length+1).fill(Infinity) as number[]);
 const previous=Array.from({length:count+1},()=>Array(units.length+1).fill(-1) as number[]);
 costs[0][0]=0;
 for(let tiles=1;tiles<=count;tiles++)for(let end=tiles;end<=units.length;end++){
  for(let start=tiles-1;start<end;start++){
   const length=prefix[end]-prefix[start];
   if(length>60||!Number.isFinite(costs[tiles-1][start]))continue;
   // Prefer meaningful pauses while keeping adjacent tiles a readable length.
   const punctuation=/[，。！？；：,.!?;:]\s*$/u.test(units[end-1].text);
   const crossedPauses=pauses[Math.max(start,end-1)]-pauses[start];
   const cost=costs[tiles-1][start]+(length-targetLength)**2+crossedPauses*30+(end<units.length&&!punctuation?3:0);
   if(cost<costs[tiles][end]){costs[tiles][end]=cost;previous[tiles][end]=start;}
  }
 }
 if(!Number.isFinite(costs[count][units.length]))return null;
 const tokens:string[]=[];
 for(let tiles=count,end=units.length;tiles>0;tiles--){
  const start=previous[tiles][end];
  tokens.unshift(units.slice(start,end).map(unit=>unit.text).join(''));end=start;
 }
 if(tokens.some(token=>!token.trim())||new Set(tokens).size<2||tokens.join('')!==complete||!tokens.some(token=>token.includes(word.word)))return null;
 return tokens;
}

export function defaultActivityDefinitions(mode:ActivityMode,words:ActivityWord[],options:{meaningLevel?:PracticeMeaningLevel}={}):ActivityDefinition[]{
 if(mode==='picture'||mode==='meaning'||mode==='relation')return matchingActivityDefaults(mode,words,options);
 const result:ActivityDefinition[]=[],seen=new Set<string>();
 for(const word of words){
  const identity=mode==='shape'?word.char:word.word;
  if(seen.has(identity))continue;
  const row=definition(mode,word);
  if(mode==='shape'){
   const prompt=shapeWordPrompt(word.word,word.char),alternatives=shapes.get(word.char)?.filter(char=>suggestShapeWord(char,word.word)&&!!prompt&&isShapeDistractorSafe(prompt,word.char,char)&&!sentenceWords.has(prompt.replace('□',char)));
   if(!han.test(word.char)||!prompt||!alternatives?.length)continue;
   row.prompt=prompt;row.answer=word.char;row.options=[word.char,...alternatives.slice(0,3)];
   row.optionWords=Object.fromEntries(row.options.map(char=>[char,suggestShapeWord(char,word.word)||(char===word.char?word.word:'')]));
   row.explanation=word.meaning?`${word.word}：${word.meaning}`:`填入「${word.char}」，組成「${word.word}」。`;
  }else if(mode==='category'){
   const entry=lessonWordClasses(word.id.split('-')[0]).find(entry=>entry.word===word.word);
   if(entry){
    row.prompt=entry.sentence;row.answer=entry.category;row.options=[...wordClassOptions];
    row.explanation=`「${word.word}」在這句中${entry.reason}，屬於${entry.category}。`;
   }else{
    const category=wordCategories.get(word.word);if(!category)continue;
    row.prompt=word.word;row.answer=category;row.options=categoryOptions(category);
    row.explanation=`「${word.word}」可歸在「${category}」。`;
   }
  }else{
   const tokens=orderedTokens(word);if(!tokens)continue;
   row.tokens=tokens;row.answer=tokens.join('');
  }
  seen.add(identity);result.push(row);
  if(result.length===49)break;
 }
 return result;
}
