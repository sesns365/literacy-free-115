import type {PracticeMode} from './practice-settings';

type PracticeLessonChoice={id:number;number:number;title:string;sentenceCount?:number;modeCounts?:Partial<Record<PracticeMode,number>>};
const activities=new Set<PracticeMode>(['shape','category','ordering','picture','meaning','relation']);

export function canStartPracticeLesson(lesson:PracticeLessonChoice,mode:PracticeMode,settings:Partial<Record<PracticeMode,boolean>>){
 if(!settings[mode])return false;
 if(mode==='sentence')return Number(lesson.sentenceCount)>0;
 return !activities.has(mode)||Number(lesson.modeCounts?.[mode])>0;
}

export function filterStudentLessons<T extends PracticeLessonChoice>(lessons:T[],mode:PracticeMode,settings:Partial<Record<PracticeMode,boolean>>,query:string,availableOnly:boolean){
 const needle=query.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,''),number=needle.match(/^第?0*(\d+)課?$/);
 return lessons.filter(lesson=>(!availableOnly||canStartPracticeLesson(lesson,mode,settings))&&(!needle||(number?Number(number[1])===lesson.number:lesson.title.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,'').includes(needle))));
}
