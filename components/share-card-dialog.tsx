'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import NextImage from 'next/image';
import {usePresentation} from './presentation-preferences';
import { Copy, Download, Link, Share2, X } from 'lucide-react';
import { cardSizes, type CardFormat } from '../lib/performance-card';
import {waitForCardFonts} from '../lib/card-readiness';

const formats = { square: 'Cuadrada', vertical: 'Vertical', wide: 'Horizontal' } as const;

function loadImage(src: string) {
 return new Promise<HTMLImageElement | undefined>(resolve => {
  const image = new Image();
  const timer = window.setTimeout(() => resolve(undefined), 12000);
  function finish(asset?: HTMLImageElement) {
   window.clearTimeout(timer);
   resolve(asset);
  }
  image.crossOrigin = 'anonymous';
  image.onload = () => finish(image);
  image.onerror = () => finish();
  image.src = src;
 });
}

export default function ShareCardDialog({ title, triggerLabel, text, path, filename, assets, draw, onClose, controls, initialFormat = 'square' }: {
 title: string;
 triggerLabel: string;
 text: string;
 path: string | null;
 filename: string;
 assets: Record<string, string>;
 draw: (canvas: HTMLCanvasElement, format: CardFormat, light: boolean, images: Record<string, HTMLImageElement | undefined>) => void;
 onClose: () => void;
 controls?: ReactNode;
 initialFormat?: CardFormat;
}) {
 const {preferences}=usePresentation();
 const [format, setFormat] = useState<CardFormat>(initialFormat);
 const [light, setLight] = useState(false);
 const [message, setMessage] = useState('');
 const [draft,setDraft]=useState<{base:string;text:string}|null>(null);
 const [assetRevision, setAssetRevision] = useState(0);
 const [loadedAssets, setImages] = useState<{ key: string; images: Record<string, HTMLImageElement | undefined> } | null>(null);
 const [rendered, setSharedFile] = useState<{ file: File; draw: typeof draw; name: string; light: boolean;palette:string } | null>(null);
 const [downloadAsset,setDownloadAsset]=useState<{file:File;url:string}|null>(null);
 const dialog = useRef<HTMLDialogElement>(null);
 const canvas = useRef<HTMLCanvasElement>(null);
 const heading = useId();
 const assetsKey = JSON.stringify(assets);
 const images = loadedAssets?.key === assetsKey ? loadedAssets.images : null;
 const [width, height] = cardSizes[format];
 const fileName = filename + '-' + format + '.png';
 const sharedFile = images && rendered?.draw === draw && rendered.name === fileName && rendered.light === light && rendered.palette===preferences.palette ? rendered.file : null;
 const downloadUrl=downloadAsset?.file===sharedFile?downloadAsset?.url:null;
 const preparation=downloadUrl?'ready':sharedFile?'url':images?'drawing':'assets';
 useEffect(()=>{
  if(!sharedFile)return;
  let active=true;
  const url=URL.createObjectURL(sharedFile);
  queueMicrotask(()=>{if(active)setDownloadAsset({file:sharedFile,url});});
  return()=>{active=false;URL.revokeObjectURL(url);};
 },[sharedFile]);

 useEffect(() => {
  const element = dialog.current;
  const trigger = document.activeElement;
  element?.showModal();
  return () => {
   element?.close();
   if (trigger instanceof HTMLElement) trigger.focus();
  };
 }, []);

 useEffect(() => {
  let active = true;
  const entries = Object.entries(JSON.parse(assetsKey) as Record<string, string>).filter(([, src]) => src);
  const fonts = waitForCardFonts(Promise.allSettled([600, 700, 800].map(weight => document.fonts.load(weight + ' 36px Poppins'))));
  Promise.all([fonts, Promise.all(entries.map(async ([key, src]) => [key, await loadImage(src)] as const))]).then(([, loaded]) => {
   if (active) setImages({ key: assetsKey, images: Object.fromEntries(loaded) });
  });
  return () => { active = false; };
 }, [assetsKey,assetRevision]);

 useEffect(() => {
  if (!canvas.current || !images) return;
  let active = true;
  try {
   draw(canvas.current, format, light, images);
   const [expectedWidth,expectedHeight]=cardSizes[format];if(canvas.current.width!==expectedWidth||canvas.current.height!==expectedHeight)throw Error('Tamaño de imagen no válido');
   canvas.current.toBlob(blob => {
    if (!active) return;
    if (blob) setSharedFile({ file: new File([blob], fileName, { type: 'image/png' }), draw, name: fileName, light,palette:preferences.palette });
    else setMessage('No pudimos preparar la imagen.');
   }, 'image/png');
  } catch {
   queueMicrotask(() => { if (active) setMessage('No pudimos preparar la imagen.'); });
  }
  return () => { active = false; };
 }, [draw, fileName, format, images, light,preferences.palette]);

 async function copy(value: string, success: string) {
  try {
   await navigator.clipboard.writeText(value);
   setMessage(success);
  } catch {
   setMessage('No pudimos copiar al portapapeles.');
  }
 }

 async function share() {
  if (!sharedFile) return;
  try {
   await navigator.share({ files: [sharedFile], title, text: editablePost });
  } catch (error) {
   if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage('No pudimos compartir. Podés descargar la imagen.');
  }
 }

 const url = path ? window.location.origin + path : '';
 const post = url ? text + '\n\n' + url : text;
 const editablePost=draft?.base===post?draft.text:post;
 const canShare = Boolean(sharedFile && navigator.canShare?.({ files: [sharedFile] }) && navigator.share);
 const canCopyImage=typeof ClipboardItem!=='undefined'&&Boolean(navigator.clipboard?.write);
 async function copyImage(){
  if(!sharedFile)return;
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':sharedFile})]);setMessage('Imagen copiada. Podés pegarla en tu publicación.');}
  catch{setMessage('No pudimos copiar la imagen. Podés descargar el PNG.');}
 }

 return <dialog ref={dialog} data-export-state={preparation} className="sl-share-dialog" aria-labelledby={heading} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
  if (event.target !== event.currentTarget) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
 }}>
  <header className="sl-share-header"><h2 id={heading}>{title}</h2><button type="button" className="icon sl-dialog-close" aria-label="Cerrar tarjeta para compartir" onClick={onClose}><X size={20}/></button></header>
  <div className="sl-share-body">
  <div className="sl-share-preview">
   <canvas data-palette={preferences.palette} ref={canvas} width={width} height={height} hidden aria-hidden="true"/>
   {downloadUrl?<NextImage className="share-png-preview" unoptimized src={downloadUrl} width={width} height={height} alt={triggerLabel}/>:<div className="share-preview-loading" style={{aspectRatio:`${width}/${height}`}} role="status">Preparando vista previa…</div>}
   {downloadUrl&&<p className="share-ready">Vista previa y PNG · {width} × {height} px</p>}
  </div>
  <div className="sl-share-options">
   {controls}
   {images&&Object.entries(assets).some(([key,src])=>src&&!images[key])&&<div className="ux-export-warning" role="status">No se pudieron cargar algunas fotos o escudos. <button type="button" className="button subtle" onClick={()=>{setImages(null);setSharedFile(null);setAssetRevision(v=>v+1);}}>Reintentar imágenes</button></div>}
   <div className="sl-share-setting">
    <span>Formato · {width} × {height} px</span>
    <div className="segmented" role="group" aria-label="Formato de la imagen">
     {(Object.keys(formats) as CardFormat[]).map(key => <button type="button" key={key} aria-pressed={format === key} className={format === key ? 'selected' : ''} onClick={() => { if (format !== key) { setSharedFile(null); setFormat(key); setMessage(''); } }}>{formats[key]}</button>)}
    </div>
   </div>
   <div className="sl-share-setting">
    <span>Tema</span>
    <div className="segmented" role="group" aria-label="Tema">
     {[false, true].map(value => <button type="button" key={String(value)} aria-pressed={light === value} className={light === value ? 'selected' : ''} onClick={() => { if (light !== value) { setSharedFile(null); setLight(value); setMessage(''); } }}>{value ? 'Claro' : 'Oscuro'}</button>)}
    </div>
   </div>
   <label>Texto del post<textarea aria-label="Texto del post" maxLength={4000} value={editablePost} onChange={event=>setDraft({base:post,text:event.target.value})}/></label>
   <div className="sl-share-actions">
    <a className="button sl-share-download" href={downloadUrl??undefined} download={sharedFile?.name} aria-disabled={!downloadUrl} onClick={event=>{if(!downloadUrl){event.preventDefault();return;}setMessage('Descarga iniciada.');}}><Download size={17}/> Descargar PNG</a>
    {canShare && <button type="button" className="button subtle" onClick={share}><Share2 size={17}/> Compartir imagen</button>}
    {canCopyImage&&<button type="button" className="button subtle" disabled={!sharedFile} onClick={()=>void copyImage()}><Copy size={17}/> Copiar imagen</button>}
    <button type="button" className="button subtle" onClick={() => copy(editablePost, 'Texto copiado.')}><Copy size={17}/> Copiar texto</button>
    {url && <button type="button" className="button subtle" onClick={() => copy(url, 'Enlace copiado.')}><Link size={17}/> Copiar enlace</button>}
   </div>
   <p className="sl-share-message" role="status">{message}</p>
  </div>
  </div>
 </dialog>;
}

