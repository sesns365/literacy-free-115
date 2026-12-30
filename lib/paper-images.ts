import type {PaperWorksheetPacket} from './paper-print';
export type PaperImageData=Record<string,{bytes:Uint8Array;dataUrl:string}>;
export const isPaperImagePath=(value:unknown):value is string=>typeof value==='string'&&/^\/pictures\/[a-z0-9_-]+\.png$/.test(value);
const cache=new Map<string,Promise<PaperImageData[string]>>();
export async function loadPaperImages(packet:PaperWorksheetPacket):Promise<PaperImageData>{
 const paths=[...new Set(packet.questions.map(q=>q.image?.src).filter((value):value is string=>!!value))];
 const result:PaperImageData={};
 await Promise.all(paths.map(async src=>{
  if(!isPaperImagePath(src))throw Error('學習單圖片來源不正確，請重新選題。');
  let pending=cache.get(src);
  if(!pending){pending=(async()=>{const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
   try{const bytes=await Promise.race([(async()=>{const response=await fetch(src,{signal:controller.signal});if(!response.ok)throw Error('圖片載入失敗，請重試。');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>1500000||bytes.length<24||[137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v))throw Error('圖片格式不正確，請重新載入。');return bytes})(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('圖片載入逾時，請重試。'))},20000)})]);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {bytes,dataUrl:'data:image/png;base64,'+btoa(binary)}}finally{clearTimeout(timer)}
  })();cache.set(src,pending);pending.catch(()=>cache.delete(src))}
  result[src]=await pending;
 }));return result;
}
