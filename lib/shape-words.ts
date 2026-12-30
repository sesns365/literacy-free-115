import examples from './shape-word-examples.json';
import collisions from './shape-word-collisions.json';
import {allWords} from './curriculum';
import type {ActivityDefinition} from './practice-activities';

const words=examples as Record<string,string[]>;
const knownWords=new Set([...allWords.map(word=>word.word),...Object.values(words).flat(),...collisions]);
const equivalentShapes=['濕溼','裡裏','沈沉','粘黏','台臺'];
export function isShapeDistractorSafe(prompt:string,answer:string,candidate:string){
 return candidate!==answer&&!equivalentShapes.some(group=>group.includes(answer)&&group.includes(candidate))&&!knownWords.has(prompt.replace('□',candidate));
}
export const isShapeWord=(word:string)=>/^[\p{Script=Han}]{2,20}$/u.test(word);
export function suggestShapeWord(char:string,avoidWord=''):string|undefined{
 const available=(words[char]||[]).filter(word=>isShapeWord(word)&&word.includes(char));
 return available.find(word=>word!==avoidWord)||available[0];
}
export function shapeWordPrompt(word:string,char:string):string|undefined{
 return isShapeWord(word)&&word.includes(char)?word.replace(char,'□'):undefined;
}

// Upgrade only a new copy of a legacy definition. Saved runs and teacher data
// are never rewritten, and uncommon custom characters remain editable.
export function upgradeShapeDefinition(definition:ActivityDefinition):ActivityDefinition{
 if(!/^\p{Script=Han}$/u.test(definition.prompt)||definition.prompt!==definition.answer)return definition;
 const target=shapeWordPrompt(definition.focusWord,definition.answer)?definition.focusWord:suggestShapeWord(definition.answer);
 if(!target)return definition;
 const prompt=shapeWordPrompt(target,definition.answer)!;
 if(definition.options.some(char=>char!==definition.answer&&!isShapeDistractorSafe(prompt,definition.answer,char)))return definition;
 const optionWords:Record<string,string>={};
 for(const char of definition.options){
  const saved=definition.optionWords?.[char];
  const example=saved&&isShapeWord(saved)&&saved.includes(char)?saved:suggestShapeWord(char,target)||(char===definition.answer?target:undefined);
  if(!example)return definition;
  optionWords[char]=example;
 }
 return {...definition,prompt,focusWord:target,optionWords};
}
