type PdfLibraries={html2canvas:(element:HTMLElement,options:Record<string,unknown>)=>Promise<HTMLCanvasElement>;jsPDF:new(options:Record<string,unknown>)=>any};
let libraryPromise:Promise<PdfLibraries>|undefined;
function loadLibraries(){
 const host=window as Window&{WorksheetPdfLibraries?:PdfLibraries};
 if(host.WorksheetPdfLibraries)return Promise.resolve(host.WorksheetPdfLibraries);
 if(!libraryPromise){
  libraryPromise=new Promise<PdfLibraries>((resolve,reject)=>{const script=document.createElement('script');const timer=setTimeout(()=>{script.remove();reject(Error('PDF 元件載入逾時，請檢查網路。'))},30000);script.src='./vendor/worksheet-pdf.js';script.onload=()=>{clearTimeout(timer);host.WorksheetPdfLibraries?resolve(host.WorksheetPdfLibraries):reject(Error('PDF 元件載入失敗。'))};script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('PDF 元件載入失敗，請檢查網路。'))};document.head.appendChild(script)})
   .catch(error=>{libraryPromise=undefined;throw error});
 }
 return libraryPromise;
}
/** Render the actual printable worksheet into a locally generated PDF. */
export async function createWorksheetPdf(html:string):Promise<Blob>{
 const {html2canvas,jsPDF}=await loadLibraries();
 const frame=document.createElement('iframe');
 frame.title='正在準備學習單 PDF';
 frame.setAttribute('aria-hidden','true');
 frame.setAttribute('sandbox','allow-same-origin');
 Object.assign(frame.style,{position:'fixed',left:'0',top:'0',width:'794px',height:'1123px',opacity:'0',pointerEvents:'none',zIndex:'-1',border:'0'});
 document.body.appendChild(frame);
 try {
  await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('學習單載入逾時，請重試。')),30000);frame.onload=()=>{clearTimeout(timer);resolve()};frame.srcdoc=html});
  const doc=frame.contentDocument;if(!doc)throw Error('無法準備學習單。');
  await doc.fonts.ready;
  await Promise.all(Array.from(doc.images).map(image=>image.decode()));
  const page=doc.querySelector('.paper-document');if(!page)throw Error('找不到學習單內容。');
  const blocks=Array.from(page.children) as HTMLElement[];
  const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  const margin=14,width=182,bottom=283;let y=14;
  for(const block of blocks){
   const canvas:HTMLCanvasElement=await html2canvas(block,{scale:1.6,backgroundColor:'#ffffff',logging:false,windowWidth:794});
   if(!canvas.width||!canvas.height)continue;
   const height=width*canvas.height/canvas.width;
   if(height<=bottom-14&&y+height>bottom){pdf.addPage();y=14}
   let offset=0;
   while(offset<canvas.height){
    const room=bottom-y;if(room<2){pdf.addPage();y=14;continue}
    const pixels=Math.min(canvas.height-offset,Math.max(1,Math.floor(room*canvas.width/width)));
    const slice=document.createElement('canvas');slice.width=canvas.width;slice.height=pixels;
    const ctx=slice.getContext('2d');if(!ctx)throw Error('無法產生 PDF，請換用其他瀏覽器。');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,slice.width,slice.height);ctx.drawImage(canvas,0,offset,canvas.width,pixels,0,0,canvas.width,pixels);
    const partHeight=width*pixels/canvas.width;pdf.addImage(slice.toDataURL('image/jpeg',.92),'JPEG',margin,y,width,partHeight);y+=partHeight;offset+=pixels;
    if(offset<canvas.height){pdf.addPage();y=14}
   }
  }
  return pdf.output('blob');
 }finally{frame.remove()}
}
