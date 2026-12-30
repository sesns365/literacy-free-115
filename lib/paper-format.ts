import type {PaperQuestion,PaperWorksheetPacket} from './paper-print';
export type PaperFormat={choiceCount:2|3|4;textSize:'standard'|'large';lineSpacing:'standard'|'wide'};
export const DEFAULT_PAPER_FORMAT:PaperFormat={choiceCount:4,textSize:'standard',lineSpacing:'standard'};
export function paperFormat(value?:Partial<PaperFormat>):PaperFormat{return {...DEFAULT_PAPER_FORMAT,...value}}
export function validPaperFormat(value:unknown):PaperFormat{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('學習單版面設定不正確。');
 const v=value as PaperFormat;
 if(![2,3,4].includes(v.choiceCount)||!['standard','large'].includes(v.textSize)||!['standard','wide'].includes(v.lineSpacing))throw Error('請選擇有效選項數、字級與行距。');
 return {choiceCount:v.choiceCount,textSize:v.textSize,lineSpacing:v.lineSpacing};
}
export const paperChoiceMode=(mode:string)=>['listening','card','sentence'].includes(mode);
export function questionWithChoiceCount(q:PaperQuestion,count:2|3|4):PaperQuestion{
 const pool=q.optionPool||q.options,answer=pool.find(option=>option.text===q.answer);
 if(!answer)return q;
 const kept=new Set([answer.text,...pool.filter(option=>option.text!==q.answer).slice(0,count-1).map(option=>option.text)]);
 return {...q,optionPool:pool,options:pool.filter(option=>kept.has(option.text))};
}
export function formatWorksheet(packet:PaperWorksheetPacket,format:PaperFormat,now=Date.now()):PaperWorksheetPacket{
 const questions=paperChoiceMode(packet.mode)?packet.questions.map(q=>questionWithChoiceCount(q,format.choiceCount)):packet.questions;
 const changed=JSON.stringify(questions.map(q=>q.options))!==JSON.stringify(packet.questions.map(q=>q.options));
 return {...packet,format,questions,generatedAt:changed?Math.max(now,packet.generatedAt+1):packet.generatedAt};
}
export function paperLayoutCss(format?:PaperFormat){const f=paperFormat(format),large=f.textSize==='large',wide=f.lineSpacing==='wide';return `.paper-prompt{font-size:${large?30:24}px;line-height:${wide?2.7:2.2}}.paper-option{font-size:${large?28:22}px;line-height:${wide?2.7:2}}.paper-example{font-size:${large?22:17}px}.paper-options{grid-template-columns:${large||wide?'1fr':'1fr 1fr'};row-gap:${wide?22:12}px}.paper-question{padding-top:${wide?22:16}px;padding-bottom:${wide?30:22}px}.paper-tiles{gap:${wide?18:10}px}.paper-writing div{height:${wide?19:13}mm}.paper-picture{display:block;width:${large?78:65}mm;max-width:100%;height:auto;margin:8px 0 14px;object-fit:contain}.paper-question-number{font-size:${large?28:22}px;line-height:${wide?2.7:2.2}}.paper-card-sounds .paper-zhuyin{font-size:${large?28:22}px}.paper-listening{font-size:${large?24:19}px}.paper-situation{font-size:${large?23:18}px}.paper-answer{font-size:${large?22:17}px;line-height:${wide?2.3:1.65}}.paper-answer b{font-size:${large?26:21}px}.paper-answer h2{font-size:${large?23:18}px}.paper-answer p{margin:${wide?12:4}px 0}.paper-explanation{font-size:${large?20:16}px}.paper-read-script{font-size:${large?28:22}px}.paper-script-phonetics{font-size:${large?44:35}px}.paper-reading-check{font-size:${large?21:17}px}.paper-note-line{font-size:${large?20:16}px}`}
