import type {SentenceToken} from './sentence-text';
import type {PaperQuestion,PaperSheetKind,PaperWorksheetPacket} from './paper-print';
import type {PracticeMode} from './practice-settings';
import {getWorksheetFont,getBpmfGlyph} from './worksheet-fonts';
import {paperFormat} from './paper-format';
import {isPaperImagePath,type PaperImageData} from './paper-images';
import {paperWorksheetId} from './paper-download';
import {PAPER_MEANING_INSTRUCTION,paperRelationInstruction} from './paper-instructions';

const XML_HEADER='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W_NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R_NS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const REL_NS='http://schemas.openxmlformats.org/package/2006/relationships';
const PAGE_WIDTH=10318;
const directions:Record<PracticeMode,string>={listening:'聽老師念語詞，圈出正確的選項。',card:'讀注音，圈出相對應的語詞。',reading:'依序讀出語詞；遇到不會的地方，可以先做記號。',sentence:'讀句子，選出空格裡的語詞。',shape:'讀語詞，圈出適合填入空格的字。',category:'讀語詞或短句，圈出正確的類別。',ordering:'將詞語排成通順的句子，寫在下方橫線上。',picture:'看圖片，圈出相對應的語詞。',meaning:PAPER_MEANING_INSTRUCTION,relation:'依照每題提示，圈出意思相近或相反的語詞。'};

/** XML 1.0 cannot contain lone surrogates or the disallowed control characters. */
function xml(value:unknown){
 return Array.from(String(value??'')).filter(char=>{const cp=char.codePointAt(0)!;return cp===9||cp===10||cp===13||(cp>=0x20&&cp<=0xD7FF)||(cp>=0xE000&&cp<=0xFFFD)||(cp>=0x10000&&cp<=0x10FFFF)}).join('').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]!));
}
const attr=(name:string,value:unknown)=>` w:${name}="${xml(value)}"`;
type RunOptions={size?:number;color?:string;bold?:boolean;font?:string};
type ParagraphOptions={style?:string;size?:number;color?:string;bold?:boolean;before?:number;after?:number;keep?:boolean;center?:boolean;indent?:number;line?:number;border?:boolean};

/** Store-only ZIP keeps generation synchronous and works in browser workers too. */
function zip(entries:[string,string|Uint8Array][]):Uint8Array{
 const encoder=new TextEncoder(),files=entries.map(([name,content])=>({name:encoder.encode(name),data:typeof content==='string'?encoder.encode(content):content}));
 const crcTable=new Uint32Array(256);
 for(let n=0;n<256;n++){let c=n;for(let i=0;i<8;i++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crcTable[n]=c>>>0}
 const crc=(bytes:Uint8Array)=>{let value=0xFFFFFFFF;for(const byte of bytes)value=crcTable[(value^byte)&0xFF]^(value>>>8);return (value^0xFFFFFFFF)>>>0};
 const locals:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
 for(const file of files){
  const checksum=crc(file.data),local=new Uint8Array(30+file.name.length+file.data.length),v=new DataView(local.buffer);
  v.setUint32(0,0x04034B50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(8,0,true);v.setUint16(12,0x5C21,true);v.setUint32(14,checksum,true);v.setUint32(18,file.data.length,true);v.setUint32(22,file.data.length,true);v.setUint16(26,file.name.length,true);
  local.set(file.name,30);local.set(file.data,30+file.name.length);locals.push(local);
  const directory=new Uint8Array(46+file.name.length),d=new DataView(directory.buffer);
  d.setUint32(0,0x02014B50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x0800,true);d.setUint16(14,0x5C21,true);d.setUint32(16,checksum,true);d.setUint32(20,file.data.length,true);d.setUint32(24,file.data.length,true);d.setUint16(28,file.name.length,true);d.setUint32(42,offset,true);directory.set(file.name,46);central.push(directory);offset+=local.length;
 }
 const centralSize=central.reduce((sum,item)=>sum+item.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);
 e.setUint32(0,0x06054B50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 const result=new Uint8Array(offset+centralSize+end.length);let position=0;
 for(const part of [...locals,...central,end]){result.set(part,position);position+=part.length}
 return result;
}

/** Builds a genuine editable Word document. Only the requested sheet is serialized;
 * answers, explanations and reading scripts are never put into a student package. */
export function buildPaperDocx(packet:PaperWorksheetPacket,kind:PaperSheetKind,fontId:string,images:PaperImageData={},worksheetName=''):Uint8Array{
 if(!getWorksheetFont(fontId).annotated&&packet.showZhuyin)packet={...packet,showZhuyin:false};
 const format=paperFormat(packet.format),fontScale=format.textSize==='large'?1.25:1,spaceScale=format.lineSpacing==='wide'?1.4:1;let inQuestion=false;
 const media:{src:string;id:string;filename:string;bytes:Uint8Array}[]=[];
 const drawing=(question:PaperQuestion,index:number)=>{if(!question.image)return '';const picture=question.image,asset=images[picture.src];if(!isPaperImagePath(picture.src)||!asset)throw Error('圖片尚未準備完成，請重試下載 Word。');let item=media.find(m=>m.src===picture.src);if(!item){item={src:picture.src,id:'rIdImage'+(media.length+1),filename:'image'+(media.length+1)+'.png',bytes:asset.bytes};media.push(item)}const width=Math.round(914400*(format.textSize==='large'?3.1:2.6)),height=Math.round(width*picture.height/picture.width);return `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${width}" cy="${height}"/><wp:docPr id="${index+1}" name="圖片 ${index+1}" descr="${xml(picture.alt)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="${item.filename}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${item.id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`};
 const selectedFont=getWorksheetFont(fontId),baseFont=selectedFont.baseFamily,teacher=kind==='teacher';
 const fontProperties=(family:string)=>`<w:rFonts${attr('ascii',family)}${attr('hAnsi',family)}${attr('eastAsia',family)}${attr('cs',family)}/>`;
 const run=(text:string,options:RunOptions={})=>{
  const size=Math.round((options.size??36)*(inQuestion?fontScale:1));
  const content=String(text).split(/\r\n|\r|\n/).map(line=>line.split('\t').map(part=>`<w:t xml:space="preserve">${xml(part)}</w:t>`).join('<w:tab/>')).join('<w:br/>');
  return `<w:r><w:rPr>${fontProperties(options.font??baseFont)}${options.bold?'<w:b/><w:bCs/>':''}<w:color${attr('val',options.color??'000000')}/><w:sz${attr('val',size)}/><w:szCs${attr('val',size)}/><w:lang w:val="zh-TW" w:eastAsia="zh-TW"/></w:rPr>${content}</w:r>`;
 };
 const paragraph=(content:string,options:ParagraphOptions={})=>`<w:p><w:pPr>${options.style?`<w:pStyle w:val="${xml(options.style)}"/>`:''}${options.keep?'<w:keepNext/>':''}<w:keepLines/>${options.border?'<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="8" w:color="999999"/></w:pBdr>':''}<w:spacing w:before="${options.before??0}" w:after="${Math.round((options.after??100)*(inQuestion?spaceScale:1))}" w:line="${Math.round((options.line??320)*(inQuestion?spaceScale:1))}" w:lineRule="auto"/>${options.indent?`<w:ind w:left="${options.indent}"/>`:''}${options.center?'<w:jc w:val="center"/>':''}</w:pPr>${content}</w:p>`;
 const textParagraph=(text:string,options:ParagraphOptions={})=>paragraph(run(text,options),options);
 // Native Word ruby is the fallback for an unavailable font glyph. It keeps the
 // teacher's explicit pronunciation editable rather than choosing a default sound.
 const ruby=(text:string,phonetic:string,size:number)=>{const actualSize=Math.round(size*(inQuestion?fontScale:1));return `<w:r><w:ruby><w:rubyPr><w:rubyAlign w:val="center"/><w:hps w:val="${Math.max(14,Math.round(actualSize*.5))}"/><w:hpsRaise w:val="${actualSize}"/><w:hpsBaseText w:val="${actualSize}"/><w:lid w:val="zh-TW"/></w:rubyPr><w:rt>${run(phonetic,{size:Math.max(14,Math.round(size*.5))})}</w:rt><w:rubyBase>${run(text,{size})}</w:rubyBase></w:ruby></w:r>`};
 const tokens=(items:SentenceToken[],show:boolean,size=40):string=>items.map(token=>{
  if(token.blank)return run('（　　　　）',{size});
  if(!show||!token.phonetic)return run(token.text,{size});
  const glyph=selectedFont.annotated?getBpmfGlyph(token.text,token.phonetic):null;
  return glyph?run(glyph,{size,font:selectedFont.family}):ruby(token.text,token.phonetic,size);
 }).join('');
 const cell=(content:string,width=PAGE_WIDTH)=>`<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${content||'<w:p/>'}</w:tc>`;
 const table=(content:string,width=PAGE_WIDTH,bordered=false)=>`<w:tbl><w:tblPr><w:tblW w:w="${width}" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="${bordered?'single':'nil'}"${bordered?' w:sz="4" w:color="C0C0C0"':''}/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${width}"/></w:tblGrid>${content}</w:tbl>`;
 const questionBlock=(content:string,together=true)=>table(`<w:tr><w:trPr>${together?'<w:cantSplit/>':''}</w:trPr>${cell(content)}</w:tr>`,PAGE_WIDTH,true)+paragraph('',{after:80,line:60});
 const optionRows=(question:PaperQuestion,show:boolean)=>question.options.map((option,index)=>{
  let content=paragraph(run(`${index+1}　`,{size:34})+tokens(option.tokens,show,36),{indent:320,after:90});
  if(option.example)content+=paragraph(run('　例：',{size:28})+tokens(option.example,packet.showZhuyin,30),{indent:640,after:110});
  return content;
 }).join('');
 const studentQuestion=(question:PaperQuestion,index:number)=>{
  const mode=packet.mode;let content='';
  if(mode==='listening')content=textParagraph(`${index+1}.　請聽老師念。`,{size:34,color:'555555',after:100});
  else if(mode==='card')content=paragraph(run(`${index+1}.　`,{size:38,bold:true})+run(question.phonetics.join('　'),{size:42}),{after:140});
  else content=paragraph(run(`${index+1}.　`,{size:38,bold:true})+tokens(question.prompt,packet.showZhuyin,40),{after:140});
  if(mode==='relation')content=textParagraph(paperRelationInstruction(question.relationType),{size:28,color:'444444',after:100,keep:true})+content;
  if(mode==='ordering'){
   content+=paragraph(question.tiles.map(tile=>tokens(tile,packet.showZhuyin,38)).join(run('　｜　',{size:30,color:'555555'})),{after:200});
   content+=paragraph(run('　',{size:42}),{after:200,line:400,border:true})+paragraph(run('　',{size:42}),{after:180,line:400,border:true});
  }
  content+=drawing(question,index);
  content+=optionRows(question,packet.showZhuyin&&mode!=='listening'&&mode!=='card');
  if(mode==='reading')content+=textParagraph('□ 我讀完了　　□ 我想再練習',{size:28,color:'444444',after:120});
  return questionBlock(content,question.prompt.length+question.options.reduce((n,o)=>n+o.tokens.length+(o.example?.length||0),0)<(fontScale>1||spaceScale>1?110:170));
 };
 const teacherQuestion=(question:PaperQuestion,index:number)=>{
  if(packet.mode==='reading')return questionBlock(paragraph(run(`${index+1}.　`,{size:38,bold:true})+tokens(question.prompt,packet.showZhuyin,40),{after:160})+textParagraph('□ 獨立讀出　□ 提示後讀出　□ 仍需練習',{size:28,after:140})+textParagraph('觀察：________________________________________________',{size:26,after:160}));
  let content=textParagraph(`第 ${index+1} 題`,{size:30,bold:true,after:120});
  if(packet.mode==='relation')content+=textParagraph(paperRelationInstruction(question.relationType),{size:28,color:'444444',after:100});
  if(packet.mode==='sentence'&&question.sentenceSpeech)content+=textParagraph(`報讀句子：${question.sentenceSpeech}`,{size:30,after:100});
  if(packet.mode==='listening'){
   content+=textParagraph(`報讀語詞：${question.word}`,{size:40,after:80});
   content+=textParagraph(question.phonetics.join('　'),{size:30,after:100});
   if(question.speechText&&question.speechText!==question.word)content+=textParagraph(`老師設定的報讀文字：${question.speechText}`,{size:28,after:90});
   content+=textParagraph('對應答案：',{size:26,color:'555555',after:70});
  }
  if(packet.mode==='ordering')content+=question.acceptedAnswers.map((answer,i)=>textParagraph(`${i?'其他可接受語序':'參考語序'}：${answer}`,{size:34,after:90})).join('');
  else{
   const correctIndex=question.options.findIndex(option=>option.text===question.answer);
   content+=textParagraph(`${correctIndex>=0?`${correctIndex+1}　`:''}${question.answer}`,{size:38,bold:true,after:100});
   if(packet.mode==='shape')content+=textParagraph(`完整語詞：${question.word}`,{size:30,after:90});
  }
  if(question.explanation)content+=textParagraph(`說明：${question.explanation}`,{size:28,color:'444444',after:100});
  return questionBlock(content);
 };
 const suffix=teacher?(packet.mode==='listening'?'教師報讀稿與答案':packet.mode==='reading'?'教師聽讀紀錄表':'教師答案卷'):'學生學習單',edition=`${packet.modeLabel}・${suffix}`,customTitle=worksheetName.trim(),title=customTitle||edition;
 const instruction=teacher?(packet.mode==='listening'?'依題號報讀，每題可念兩次；本頁含答案，請由老師保管。':packet.mode==='reading'?'請逐一聽讀並勾選表現，可記下需要提示的字詞。':'供教師核對；學生學習單另行列印。'):directions[packet.mode];
 let body=textParagraph(title,{style:'Title',size:42,bold:true,after:90,keep:true})+(customTitle?textParagraph(edition,{size:30,after:90,keep:true}):'')+textParagraph(`${packet.bookLabel}　｜　第 ${packet.lesson.number} 課 ${packet.lesson.title}　｜　共 ${packet.questions.length} 題`,{size:25,color:'555555',after:220,keep:true})+textParagraph('班級：____________　姓名：____________　日期：____________',{size:28,after:180,keep:true})+textParagraph(instruction,{size:28,color:'606060',after:180,border:true,keep:true});
 body+=packet.questions.map((question,index)=>{inQuestion=true;const content=teacher?teacherQuestion(question,index):studentQuestion(question,index);inQuestion=false;return content}).join('');
 const document=`${XML_HEADER}<w:document xmlns:w="${W_NS}" xmlns:r="${R_NS}"><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="794" w:bottom="907" w:left="794" w:header="400" w:footer="400" w:gutter="0"/><w:cols w:space="720"/><w:docGrid w:linePitch="360"/></w:sectPr></w:body></w:document>`;
 const styles=`${XML_HEADER}<w:styles xmlns:w="${W_NS}"><w:docDefaults><w:rPrDefault><w:rPr>${fontProperties(baseFont)}<w:color w:val="000000"/><w:sz w:val="36"/><w:szCs w:val="36"/><w:lang w:val="zh-TW" w:eastAsia="zh-TW"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="320" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:color w:val="000000"/><w:sz w:val="42"/></w:rPr></w:style></w:styles>`;
 const fontTable=`${XML_HEADER}<w:fonts xmlns:w="${W_NS}">${[...new Set([baseFont,...(selectedFont.annotated?[selectedFont.family]:[])])].map(family=>`<w:font w:name="${xml(family)}"><w:charset w:val="88"/><w:family w:val="roman"/><w:pitch w:val="variable"/></w:font>`).join('')}</w:fonts>`;
 const footer=`${XML_HEADER}<w:ftr xmlns:w="${W_NS}">${paragraph(run(`學習單編號：${paperWorksheetId(packet)}　｜　識字語詞研究所・由特工365製作`,{size:18,color:'666666'}),{center:true,after:0})}</w:ftr>`;
 const relationships=(items:{id:string;type:string;target:string}[])=>`${XML_HEADER}<Relationships xmlns="${REL_NS}">${items.map(item=>`<Relationship Id="${xml(item.id)}" Type="${xml(item.type)}" Target="${xml(item.target)}"/>`).join('')}</Relationships>`;
 const contentTypes=`${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${media.length?'<Default Extension="png" ContentType="image/png"/>':''}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
 return zip([
  ['[Content_Types].xml',contentTypes],
  ['_rels/.rels',relationships([{id:'rId1',type:`${R_NS}/officeDocument`,target:'word/document.xml'},{id:'rId2',type:'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',target:'docProps/core.xml'},{id:'rId3',type:`${R_NS}/extended-properties`,target:'docProps/app.xml'}])],
  ['docProps/core.xml',`${XML_HEADER}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title><dc:creator>識字語詞研究所・特工365</dc:creator><dc:language>zh-TW</dc:language></cp:coreProperties>`],
  ['docProps/app.xml',`${XML_HEADER}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>識字語詞研究所</Application></Properties>`],
  ['word/document.xml',document],['word/styles.xml',styles],['word/fontTable.xml',fontTable],['word/footer1.xml',footer],
  ['word/settings.xml',`${XML_HEADER}<w:settings xmlns:w="${W_NS}"><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`],
  ...media.map(item=>['word/media/'+item.filename,item.bytes] as [string,Uint8Array]),
  ['word/_rels/document.xml.rels',relationships([{id:'rId1',type:`${R_NS}/styles`,target:'styles.xml'},{id:'rId2',type:`${R_NS}/fontTable`,target:'fontTable.xml'},{id:'rId3',type:`${R_NS}/footer`,target:'footer1.xml'},{id:'rId4',type:`${R_NS}/settings`,target:'settings.xml'},...media.map(item=>({id:item.id,type:`${R_NS}/image`,target:'media/'+item.filename}))])]
 ]);
}
