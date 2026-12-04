import {createHash} from 'node:crypto';
import sharp from 'sharp';

export type ProfileImageSlot='avatar'|'banner';
export async function normalizeProfileImage(data:string,slot:ProfileImageSlot){
 const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
 if(!match)throw Error('Elegí una imagen JPG, PNG o WebP.');
 const bytes=Buffer.from(match[2],'base64');
 if(bytes.length>(slot==='avatar'?220000:520000)||bytes.toString('base64')!==match[2])throw Error('La imagen es demasiado grande o no es válida.');
 try{
  const input=sharp(bytes,{limitInputPixels:8_000_000,animated:false,failOn:'warning'}),meta=await input.metadata();
  if(!['png','jpeg','webp'].includes(meta.format??'')||(meta.pages??1)>1)throw Error('Formato no permitido');
  const size=slot==='avatar'?{width:480,height:480}:{width:1500,height:500};
  const output=await input.rotate().resize({...size,fit:'cover'}).webp({quality:86,effort:4}).toBuffer();
  return {bytes:output,revision:createHash('sha256').update(output).digest('hex')};
 }catch{throw Error('No pudimos leer la imagen. Probá con otra foto JPG, PNG o WebP.');}
}
