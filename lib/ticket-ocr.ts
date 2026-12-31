'use client';
import type {Worker} from 'tesseract.js';
export async function readTicketImage(file:File,onProgress:(percent:number)=>void,signal:AbortSignal):Promise<string>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Elegí una captura PNG, JPG o WebP.');
 if(file.size>8*1024*1024||!file.size)throw Error('La captura debe pesar entre 1 byte y 8 MB.');
 const head=new Uint8Array(await file.slice(0,12).arrayBuffer()),png=[137,80,78,71,13,10,26,10].every((n,i)=>head[i]===n),jpeg=head[0]===255&&head[1]===216&&head[2]===255,webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP';
 if(!(file.type==='image/png'&&png||file.type==='image/jpeg'&&jpeg||file.type==='image/webp'&&webp))throw Error('El archivo no corresponde a una imagen PNG, JPG o WebP válida.');
 let worker:Worker|null=null,timer:ReturnType<typeof setTimeout>|undefined,stopped=false;
 const cancel=()=>{stopped=true;void worker?.terminate().catch(()=>{});};
 signal.addEventListener('abort',cancel,{once:true});
 try{
  const bitmap=await createImageBitmap(file);if(signal.aborted){bitmap.close();throw Error('Lectura cancelada.');}
  if(bitmap.width*bitmap.height>24000000||bitmap.width<100||bitmap.height<100){bitmap.close();throw Error('La imagen debe ser una captura legible de hasta 24 megapíxeles.');}
  const scale=Math.min(2,2200/bitmap.width,3600/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const context=canvas.getContext('2d');if(!context){bitmap.close();throw Error('No pudimos abrir esta captura.');}context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const {createWorker}=await import('tesseract.js');if(signal.aborted)throw Error('Lectura cancelada.');
  const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{cancel();reject(Error('La lectura tardó demasiado. Podés revisar el texto o cargarlo manualmente.'));},90000);});
  const read=async()=>{worker=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr',langPath:'/ocr',workerBlobURL:false,errorHandler:()=>{},logger:event=>{if(!signal.aborted&&!stopped&&event.status==='recognizing text')onProgress(Math.round(event.progress*100));}});if(signal.aborted||stopped){cancel();throw Error('Lectura cancelada.');}const result=await worker.recognize(canvas);return result.data.text.slice(0,16000);};
  return await Promise.race([read(),timeout,new Promise<never>((_,reject)=>{if(signal.aborted)reject(Error('Lectura cancelada.'));else signal.addEventListener('abort',()=>reject(Error('Lectura cancelada.')),{once:true});})]);
 }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);const current=worker as Worker|null;await current?.terminate().catch(()=>{});}
}
