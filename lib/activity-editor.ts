import type {ActivityDefinition} from './practice-activities';
import {currentActivityReadings} from './activity-readings';

export const CATEGORY_PRESETS=[
 {id:'word-class',label:'詞性：名詞、動詞、形容詞',options:['名詞','動詞','形容詞']},
 {id:'living',label:'生活：人物、動物、植物、物品',options:['人物','動物','植物','物品']},
 {id:'food',label:'生活：水果、蔬菜、文具、交通工具',options:['水果','蔬菜','文具','交通工具']},
] as const;
export function categoryPresetQuestions(questions:ActivityDefinition[],ids:readonly string[],presetId:string){
 const preset=CATEGORY_PRESETS.find(item=>item.id===presetId);if(!preset)throw Error('請選擇分類選項範本。');
 const selected=new Set(ids);
 return questions.map(question=>{if(!selected.has(question.id))return question;const options=[...preset.options],answer=options.some(option=>option===question.answer)?question.answer:'';const next={...question,options,answer};return {...next,readings:currentActivityReadings(next)};});
}
export function duplicateActivityQuestion(question:ActivityDefinition,id:string):ActivityDefinition{
 return {...structuredClone(question),id};
}
