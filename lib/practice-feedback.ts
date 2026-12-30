type FeedbackQuestion={word:string;answer?:string;prompt?:string;explanation?:string;explanationSpeech?:string;meaning?:string;optionWords?:Record<string,string>;optionSpeechTexts?:Record<string,string>;exampleSpeechTexts?:Record<string,string>};
type FeedbackSettings={cardFeedback?:boolean;cardReadAnswer?:boolean;sentenceRead?:boolean;activityRead?:boolean};

export function canSpeakPracticeFeedback(mode:string,settings:FeedbackSettings){
 if(mode==='card')return settings.cardFeedback!==false&&settings.cardReadAnswer===true;
 if(mode==='sentence')return settings.sentenceRead===true;
 if(['shape','category','ordering','picture','meaning','relation'].includes(mode))return settings.activityRead!==false;
 return mode==='listening'||mode==='reading';
}

// The visible feedback and its spoken version share the same content.
export function getPracticeFeedback(mode:string,question:FeedbackQuestion,correct:boolean,showFeedback=true){
 if(!showFeedback)return {title:'已作答',detail:'',speechText:''};
 const answer=question.answer??question.word;
 const shapeWord=mode==='shape'&&question.prompt?.includes('□')?question.prompt.replace('□',answer):'';
 const title=correct?(mode==='reading'?'辨識相符！':'答對了！'):mode==='reading'?'再練習一次':mode==='ordering'?`和參考順序不同，可以參考：${answer}`:`再認識一次：${shapeWord||answer}`;
 let detail=mode==='reading'?'':question.explanation||(question.meaning?`${question.word}：${question.meaning}`:'');
 let spokenDetail=mode==='reading'?'':question.explanationSpeech||detail,spokenTitle=title;
 if(shapeWord){
  const example=question.optionWords?.[answer];
  const answerDetail=`正確語詞是「${shapeWord}」，空格填「${answer}」${example&&example!==answer?`（${example}的${answer}）`:''}。`;
  const spokenAnswer=question.optionSpeechTexts?.[answer]||answer,spokenExample=question.exampleSpeechTexts?.[answer]||example;
  const spokenWord=question.prompt!.replace('□',spokenAnswer);
  const spokenAnswerDetail=`正確語詞是「${spokenWord}」，空格填「${spokenAnswer}」${example&&example!==answer?`（${spokenExample}的${spokenAnswer}）`:''}。`;
  if(!correct)spokenTitle=`再認識一次：${spokenWord}`;
  detail=answerDetail+(detail?' '+detail:'');spokenDetail=spokenAnswerDetail+(spokenDetail?' '+spokenDetail:'');
 }
 const speechText=spokenTitle+(/[。！？!?]$/.test(spokenTitle)?'':'。')+(spokenDetail?' '+spokenDetail:'');
 return {title,detail,speechText};
}
