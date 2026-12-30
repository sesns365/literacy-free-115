import type {PaperSheetKind,PaperWorksheetPacket} from './paper-print';
import {getWorksheetFont} from './worksheet-fonts';

/** The same generated question packet keeps its identity across sheet and font changes. */
export function paperWorksheetId(packet:PaperWorksheetPacket):string{
 const timestamp=Number.isFinite(packet.generatedAt)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(packet.generatedAt))):0;
 return `WS-${timestamp.toString(36).toUpperCase()}`;
}

function filenamePart(value:unknown,limit:number,fallback:string):string{
 const clean=Array.from(String(value??'').normalize('NFC'))
  .filter(char=>{const point=char.codePointAt(0)!;return point<0xD800||point>0xDFFF})
  .join('').replace(/[<>:"/\\|?*\u0000-\u001F\u007F]/g,'-').replace(/\s+/g,' ').replace(/-+/g,'-').replace(/^[ .-]+|[ .-]+$/g,'')||fallback;
 let result='';
 for(const char of clean){if(result.length+char.length>limit)break;result+=char}
 return result.replace(/[ .-]+$/g,'')||fallback;
}

/** Keep filenames readable on Windows while retaining the shared packet identity. */
export function paperDownloadFilename(packet:PaperWorksheetPacket,kind:PaperSheetKind,fontId:string,extension:'docx'|'html'|'pdf',worksheetName=''):string{
 const named=!!worksheetName.trim();
 const parts=[
  ...(named?[filenamePart(worksheetName,32,'學習單')]:[filenamePart(packet.bookLabel,24,'教材'),filenamePart(`第${packet.lesson.number}課 ${packet.lesson.title}`,28,'課次')]),
  ...(named && packet.modeLabel && worksheetName.includes(packet.modeLabel)?[]:[filenamePart(packet.modeLabel,16,'語詞練習')]),
  kind==='teacher'?'教師卷':'學生卷',
  ...(fontId==='iansui'?[]:[filenamePart(getWorksheetFont(fontId).label,12,'字型')]),
  ...(packet.showZhuyin&&getWorksheetFont(fontId).annotated?[]:['無注音']),
  paperWorksheetId(packet)
 ];
 return `${parts.join('_')}.${extension}`;
}
