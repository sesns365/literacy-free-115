// Server-only: keep the pronunciation dictionary out of the browser bundle.
import {annotateSentence,plainSentence} from './sentence-phonetics';
import type {ActivityDefinition} from './practice-activities';

type PreferredWord={word:string;phonetics:string[];speechText?:string};
/** Preserve exact teacher corrections in both online questions and paper packets. */
export function annotateActivityQuestions<T extends ActivityDefinition>(questions:T[],words:PreferredWord[]=[]){
 return questions.map(question=>{
  const reading=question.readings;
  const annotate=(source:string,annotation?:string)=>annotateSentence(annotation||source,words).map(token=>token.text==='□'?{text:'[  ]',blank:true}:token);
  const speech=(source:string,override?:string)=>override||words.find(word=>word.word===source)?.speechText||plainSentence(source).replaceAll('□','空格');
  return {...question,
   promptTokens:annotate(question.prompt,reading?.prompt?.annotation),
   optionTokens:Object.fromEntries(question.options.map(option=>[option,annotate(option,reading?.options?.[option]?.annotation)])),
   optionWordTokens:Object.fromEntries(Object.entries(question.optionWords||{}).map(([key,word])=>[key,annotate(word,reading?.examples?.[key]?.annotation)])),
   tokenTokens:question.tokens.map((token,index)=>annotate(token,reading?.tokens?.[index]?.annotation)),
   promptSpeech:speech(question.prompt,reading?.prompt?.speechText),
   optionSpeechTexts:Object.fromEntries(question.options.map(option=>[option,speech(option,reading?.options?.[option]?.speechText)])),
   exampleSpeechTexts:Object.fromEntries(Object.entries(question.optionWords||{}).map(([key,word])=>[key,speech(word,reading?.examples?.[key]?.speechText)])),
   tokenSpeechTexts:question.tokens.map((token,index)=>speech(token,reading?.tokens?.[index]?.speechText)),
   explanationSpeech:speech(question.explanation,reading?.explanation?.speechText)
  };
 });
}
