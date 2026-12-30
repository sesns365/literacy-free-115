import {csv} from './export';
import {getLesson} from './curriculum';
import {practiceLabels,type PracticeMode} from './practice-settings';

type ExportStep={lesson:number;mode:PracticeMode;index:number;status:string;answered:number;total:number|null;unavailable?:boolean;reason?:string};
type ExportStudent={name:string;groupName?:string;status:string;completedSteps:number;totalSteps:number;unavailable:boolean;reason:string;steps:ExportStep[]};
type ExportTask={title:string;bookLabel:string;opensOn:string;dueOn?:string;archived:boolean;available:boolean;students?:ExportStudent[]};
const studentStatuses:Record<string,string>={not_started:'尚未開始',active:'進行中',completed:'已完成'};
const stepStatuses:Record<string,string>={not_started:'尚未開始',active:'進行中',completed:'已完成',stopped:'暫停中',removed:'紀錄已移除'};
export function taskProgressCSV(task:ExportTask){
 const rows:(string|number)[][]=[['任務名稱','教材','開放日期（臺灣）','截止日期（臺灣）','任務狀態','學生姓名或代號','目前分組','學生完成狀態','已完成步驟','全部步驟','目前阻礙原因','步驟','課次','模式','步驟狀態','已作答題數','實際總題數','步驟阻礙原因']];
 for(const student of task.students||[])for(const step of student.steps){
  const lesson=getLesson(step.lesson),removed=step.status==='removed';
  rows.push([task.title,task.bookLabel,task.opensOn||'立即開放',task.dueOn||'未設定',task.archived?'已關閉':task.available?'開放中':'尚未開放',student.name,student.groupName||'未分組',studentStatuses[student.status]||student.status,student.completedSteps,student.totalSteps,student.reason||'',step.index+1,`第 ${lesson?.number??step.lesson} 課${lesson?.title?' '+lesson.title:''}`,practiceLabels[step.mode],stepStatuses[step.status]||step.status,removed?'紀錄已移除':step.total===null?'尚未開始':step.answered,removed?'紀錄已移除':step.total===null?'尚未產生題目':step.total,step.reason||'']);
 }
 return csv(rows);
}
export function taskProgressFilename(title:string){return `任務進度-${title.replace(/[\x00-\x1f<>:"/\\|?*]/g,'_').slice(0,60)||'未命名'}.csv`;}
export function taskPageChanged(previous:{id:string}[],previousTotal:number,next:{tasks:{id:string}[];total:number;hasMore?:boolean}){
 const ids=new Set(previous.map(task=>task.id)),overlap=next.tasks.some(task=>ids.has(task.id));
 return overlap||previousTotal!==next.total||(!next.hasMore&&previous.length+next.tasks.length<next.total);
}
