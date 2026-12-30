type ActivitySearchSource={prompt:string;answer:string;optionsText?:string;options?:string[];optionWords?:Record<string,string>;tokensText?:string;tokens?:string[];alternativesText?:string;focusWord:string;explanation:string};

// Keep IDs, order and drafts untouched. NFKC also accepts full-width question numbers.
export function normalizeMaterialSearch(value:string){return value.normalize('NFKC').toLocaleLowerCase('zh-TW').replace(/\s+/gu,'');}
export function matchesMaterialSearch(fields:readonly string[],query:string){
 const needle=normalizeMaterialSearch(query);
 return !needle||fields.some(field=>normalizeMaterialSearch(field).includes(needle));
}
export function filterActivityQuestions<T extends ActivitySearchSource>(questions:readonly T[],query:string){
 return questions.map((question,index)=>({question,index})).filter(({question,index})=>matchesMaterialSearch([
  `第 ${index+1} 題`,String(index+1),question.prompt,question.answer,question.optionsText??question.options?.join('\n')??'',
  ...Object.values(question.optionWords||{}),question.tokensText??question.tokens?.join('\n')??'',question.alternativesText||'',question.focusWord,question.explanation,
 ],query));
}
