'use client';
import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import {Camera,ImagePlus,Trash2,Check,LoaderCircle} from 'lucide-react';
import {profileCrop} from '../lib/community-image-crop';
import type {CommunityResponse,SocialProfile} from '../lib/community-types';
import styles from './community.module.css';
import {teamNames} from '../lib/team-overview';
import {profileSpecialties,type ProfileSpecialty} from '../lib/community-profile';
type Slot='avatar'|'banner';
type Selection={slot:Slot;bitmap:ImageBitmap};
export default function CommunityProfileEditor({profile,onSaved}:{profile:SocialProfile;onSaved:(result:CommunityResponse)=>void}){
 const [favoriteTeam,setFavoriteTeam]=useState(profile.favoriteTeam??''),[specialties,setSpecialties]=useState<ProfileSpecialty[]>(profile.specialties??[]);
 const [name,setName]=useState(profile.name),[handle,setHandle]=useState(profile.handle),[bio,setBio]=useState(profile.bio),[draft,setDraft]=useState<Partial<Record<Slot,string|null>>>({}),[selection,setSelection]=useState<Selection|null>(null),[pending,setPending]=useState(false),[error,setError]=useState('');
 const fileInput=useRef<HTMLInputElement>(null),target=useRef<Slot>('avatar');
 useEffect(()=>()=>selection?.bitmap.close(),[selection]);
 function choose(slot:Slot){target.current=slot;fileInput.current?.click();}
 async function select(file:File|undefined){
  if(!file)return;setError('');setPending(true);
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Elegí una foto JPG, PNG o WebP.');
   if(file.size>8_000_000)throw Error('La foto puede pesar hasta 8 MB.');
   const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
   if(bitmap.width*bitmap.height>25_000_000||!bitmap.width||!bitmap.height){bitmap.close();throw Error('Elegí una imagen de hasta 25 megapíxeles.');}
   setSelection({slot:target.current,bitmap});
  }catch(e){setError(e instanceof Error?e.message:'No pudimos abrir esa imagen.');}finally{setPending(false);}
 }
 async function save(e:React.FormEvent){
  e.preventDefault();if(pending||selection||!changed)return;setPending(true);setError('');
  try{
   const response=await fetch('/api/community/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,handle:handle.toLowerCase(),bio,favoriteTeam:favoriteTeam||null,specialties,...draft})});
   const data=await response.json() as CommunityResponse&{error?:string};if(!response.ok)throw Error(data.error??'No pudimos guardar tu perfil.');onSaved(data);
  }catch(e){setError(e instanceof Error?e.message:'No pudimos guardar tu perfil.');}finally{setPending(false);}
 }
 const avatar=draft.avatar===undefined?profile.avatar:draft.avatar,banner=draft.banner===undefined?profile.banner:draft.banner;
 const changed=name!==profile.name||handle!==profile.handle||bio!==profile.bio||favoriteTeam!==(profile.favoriteTeam??'')||[...specialties].sort().join(',')!==[...(profile.specialties??[])].sort().join(',')||avatar!==profile.avatar||banner!==profile.banner;
 return <form className={styles.editForm} onSubmit={save} aria-busy={pending}>
  <p className={styles.editorIntro}>Tu espacio en Statlane. Dale una identidad propia.</p>
  <div className={styles.editorCover}>{banner?<Image src={banner} alt="Vista previa de tu portada" fill sizes="540px" unoptimized/>:<span>STATLANE<span>EL JUEGO, A TU MANERA.</span></span>}<button type="button" aria-label="Cambiar portada" className={styles.photoOverlay} onClick={()=>choose('banner')} disabled={pending}><ImagePlus size={20}/></button></div>
  <div className={styles.editorIdentity}><button type="button" className={styles.editorAvatar} aria-label="Cambiar foto de perfil" onClick={()=>choose('avatar')} disabled={pending}>{avatar?<Image src={avatar} alt="Vista previa de tu foto de perfil" width={112} height={112} unoptimized/>:<span>{name.slice(0,2).toUpperCase()}</span>}<i><Camera size={16}/></i></button><span><strong>{name||'Tu nombre'}</strong><small>@{handle}</small></span></div>
  <div className={styles.imageControls}>{(['avatar','banner'] as const).map(slot=><div key={slot}><button type="button" className={styles.outline} disabled={pending} onClick={()=>choose(slot)}>{slot==='avatar'?<Camera size={16}/>:<ImagePlus size={16}/>} {slot==='avatar'?'Cambiar foto':'Cambiar portada'}</button>{(slot==='avatar'?avatar:banner)&&<button type="button" className={styles.iconButton} aria-label={slot==='avatar'?'Quitar foto de perfil':'Quitar portada'} disabled={pending} onClick={()=>{setDraft(d=>({...d,[slot]:null}));setSelection(null);}}><Trash2 size={16}/></button>}</div>)}</div>
  <input ref={fileInput} className={styles.srOnly} type="file" accept="image/jpeg,image/png,image/webp" tabIndex={-1} aria-label="Archivo de imagen" onChange={e=>{void select(e.target.files?.[0]);e.target.value='';}}/>
  {selection&&<ImageCropper key={selection.slot} selection={selection} onApply={data=>{setDraft(d=>({...d,[selection.slot]:data}));setSelection(null);}} onCancel={()=>setSelection(null)}/>}
  <p className={styles.imageHelp}>JPG, PNG o WebP · hasta 8 MB. Podés ajustar el recorte antes de guardar.</p>
  <label>Nombre visible<input disabled={pending} value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={60} required autoComplete="nickname"/><small>{name.length}/60</small></label>
  <label>Nombre de usuario<span className={styles.handleInput}><span>@</span><input disabled={pending} value={handle} onChange={e=>setHandle(e.target.value.toLowerCase())} minLength={3} maxLength={24} pattern="[a-z][a-z0-9_]{2,23}" required autoCapitalize="none" autoCorrect="off" spellCheck={false}/></span><small>3–24 caracteres: letras, números y guion bajo.</small></label>
  <label>Biografía<textarea disabled={pending} value={bio} onChange={e=>setBio(e.target.value)} maxLength={180} rows={3} placeholder="Tu equipo, tus estadísticas favoritas, tu forma de ver el juego…"/><small>{bio.length}/180</small></label>
  <label>Equipo favorito<select disabled={pending} value={favoriteTeam} onChange={e=>setFavoriteTeam(e.target.value)}><option value="">Sin elegir</option>{Object.entries(teamNames).map(([code,name])=><option value={code} key={code}>{name}</option>)}</select></label>
  <fieldset className={styles.specialtyPicker}><legend>Tus especialidades <small>Elegí hasta 4</small></legend>{(Object.keys(profileSpecialties) as ProfileSpecialty[]).map(key=><label key={key}><input type="checkbox" checked={specialties.includes(key)} disabled={pending||!specialties.includes(key)&&specialties.length>=4} onChange={e=>setSpecialties(old=>e.target.checked?[...old,key]:old.filter(s=>s!==key))}/>{profileSpecialties[key]}</label>)}</fieldset>
  {error&&<p className={styles.editorError} role="alert">{error}</p>}
  <div className={styles.editorFooter}><div><strong className={styles.saveState} role="status">{pending?'Guardando tus cambios…':changed?'Cambios sin guardar':'Tu perfil está actualizado'}</strong><small>Tu perfil es público. Tu correo permanece privado.</small></div><button className={styles.primary} disabled={pending||!!selection||!changed}>{pending?<LoaderCircle size={17}/>:<Check size={17}/>} {pending?'Guardando…':'Guardar perfil'}</button></div>
 </form>;
}
function ImageCropper({selection,onApply,onCancel}:{selection:Selection;onApply:(data:string)=>void;onCancel:()=>void}){
 const [zoom,setZoom]=useState(1),[x,setX]=useState(50),[y,setY]=useState(50),[busy,setBusy]=useState(false),[error,setError]=useState('');const canvas=useRef<HTMLCanvasElement>(null),avatar=selection.slot==='avatar';
 useEffect(()=>{const el=canvas.current,context=el?.getContext('2d');if(!el||!context)return;const crop=profileCrop(selection.bitmap.width,selection.bitmap.height,avatar?1:3,zoom,x,y);context.clearRect(0,0,el.width,el.height);context.drawImage(selection.bitmap,crop.sx,crop.sy,crop.width,crop.height,0,0,el.width,el.height);},[selection,avatar,zoom,x,y]);
 async function apply(){
  if(!canvas.current||busy)return;setBusy(true);setError('');
  try{let blob:Blob|null=null;for(const quality of [.88,.78,.65]){blob=await new Promise<Blob|null>(resolve=>canvas.current!.toBlob(resolve,'image/webp',quality));if(blob&&blob.size<=(avatar?210000:510000))break;}if(!blob||blob.type!=='image/webp'||blob.size>(avatar?210000:510000))throw Error('No pudimos preparar esta imagen. Probá con otra foto.');const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('No pudimos leer la foto.'));reader.readAsDataURL(blob!);});onApply(data);}catch(e){setError(e instanceof Error?e.message:'No pudimos recortar la foto.');}finally{setBusy(false);}
 }
 return <section className={styles.cropper} aria-label="Ajustar imagen"><strong>{avatar?'Ajustá tu foto de perfil':'Ajustá tu portada'}</strong><canvas ref={canvas} width={avatar?480:1500} height={avatar?480:500} className={avatar?styles.roundCrop:styles.bannerCrop} aria-label="Vista previa del recorte"/>{[{label:'Zoom',value:zoom,min:1,max:3,step:.05,set:setZoom},{label:'Posición horizontal',value:x,min:0,max:100,step:1,set:setX},{label:'Posición vertical',value:y,min:0,max:100,step:1,set:setY}].map(v=><label key={v.label}>{v.label}<input type="range" min={v.min} max={v.max} step={v.step} value={v.value} onChange={e=>v.set(Number(e.target.value))}/></label>)}{error&&<p role="alert">{error}</p>}<div><button type="button" className={styles.outline} disabled={busy} onClick={onCancel}>Cancelar recorte</button><button type="button" className={styles.primary} disabled={busy} onClick={()=>void apply()}>{busy?'Preparando…':'Usar recorte'}</button></div></section>;
}
