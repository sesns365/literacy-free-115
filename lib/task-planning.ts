import {getLesson} from './curriculum';
import {PRACTICE_MODES,type PracticeMode} from './practice-settings';
export type TaskStep={bookId:string;lesson:number;mode:PracticeMode;questionCount?:number};
export function normalizeTaskSteps(value:unknown,allowEmpty=false):TaskStep[]{
 if(!Array.isArray(value)||(!allowEmpty&&!value.length)||value.length>10)throw Error('每份任務請安排 1～10 個步驟。');
 const steps=value.map(step=>{const lesson=getLesson(step?.lesson);if(!lesson||lesson.bookId!==step.bookId||!PRACTICE_MODES.includes(step.mode))throw Error('請選擇有效的教材、課次與練習模式。');if(step.questionCount!==undefined&&(!Number.isInteger(step.questionCount)||step.questionCount<0||step.questionCount>50))throw Error('題量請選擇 1 至 50 題或全部。');return {bookId:lesson.bookId,lesson:lesson.id,mode:step.mode,...(step.questionCount===undefined?{}:{questionCount:step.questionCount})};});
 if(steps.some(step=>step.bookId!==steps[0].bookId))throw Error('一份任務請使用同一本教材；不同教材請分別指派。');return steps;
}
