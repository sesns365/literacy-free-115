import {getWorksheetFont} from './worksheet-fonts';

// Keep the selected fonts inside the preview and downloaded HTML so the same
// worksheet still prints correctly when the HTML is opened without a network.
const cached=new Map<string,Promise<string>>();
const FONT_DOWNLOAD_TIMEOUT_MS=30_000;
function fontData(path:string){
 let promise=cached.get(path);
 if(!promise){
  const controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>;
  const timeout=new Promise<never>((_,reject)=>{
   timer=setTimeout(()=>{
    reject(Error('字型載入逾時，請確認網路連線後重試載入字型。'));
    controller.abort();
   },FONT_DOWNLOAD_TIMEOUT_MS);
  });
  const download=(async()=>{
   const response=await fetch(path,{credentials:'same-origin',signal:controller.signal}).catch(()=>{
    throw Error('字型暫時無法下載，請確認網路連線後重試載入字型。');
   });
   if(!response.ok)throw Error('字型暫時無法下載，請重試載入字型。');
   const bytes=new Uint8Array(await response.arrayBuffer().catch(()=>{
    throw Error('字型下載中斷，請確認網路連線後重試載入字型。');
   }));
   if(bytes.length<4||String.fromCharCode(...bytes.subarray(0,4))!=='wOF2')throw Error('字型檔案不完整，請重試載入字型。');
   let binary='';for(let offset=0;offset<bytes.length;offset+=16384)binary+=String.fromCharCode(...bytes.subarray(offset,offset+16384));
   return 'data:font/woff2;base64,'+btoa(binary);
  })();
  // Race the complete response, including its body. Aborting alone cannot bound
  // a stalled implementation that does not settle its promise after an abort.
  promise=Promise.race([download,timeout]).finally(()=>clearTimeout(timer));
  cached.set(path,promise);
  promise.catch(()=>{if(cached.get(path)===promise)cached.delete(path)});
 }
 return promise;
}
export async function loadPaperFontCss(id:string){
 const font=getWorksheetFont(id),base=getWorksheetFont('iansui');
 if(font.id==='kai')return '';
 const fonts=font.annotated?[base,font]:[base];
 const faces=await Promise.all(fonts.map(async entry=>`@font-face{font-family:"${entry.family}";src:url("${await fontData(entry.webPath)}") format("woff2");font-style:normal;font-weight:400;font-display:block}`));
 return faces.join('\n');
}
