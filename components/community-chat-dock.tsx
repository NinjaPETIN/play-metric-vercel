'use client';
import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {MessageCircle,ArrowUpRight,X} from 'lucide-react';
import styles from './community-chat-dock.module.css';
import {socialChannels} from '../lib/community-types';
const Chat=dynamic(()=>import('./community-chat'),{loading:()=> <p className={styles.loading}>Abriendo el chat…</p>});
const subscribe=(notify:()=>void)=>{window.addEventListener('storage',notify);window.addEventListener('statlane:chat-dock',notify);return()=>{window.removeEventListener('storage',notify);window.removeEventListener('statlane:chat-dock',notify);};};
const subscribeMobile=(notify:()=>void)=>{const mq=window.matchMedia('(max-width:700px)');mq.addEventListener('change',notify);return()=>mq.removeEventListener('change',notify);};
export default function CommunityChatDock({accountScope,authenticated}:{accountScope:string;authenticated:boolean}){
 const [channel,setChannel]=useState<keyof typeof socialChannels>('general'),[drafts,setDrafts]=useState<Partial<Record<keyof typeof socialChannels,string>>>({});
 const key='statlane:chat-dock:v1:'+accountScope,[fallback,setFallback]=useState<boolean|null>(null),launcher=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDialogElement>(null);
 const snapshot=useSyncExternalStore(subscribe,useCallback(()=>{try{return localStorage.getItem(key)??'closed';}catch{return 'unavailable';}},[key]),()=>null),mobile=useSyncExternalStore(subscribeMobile,()=>window.matchMedia('(max-width:700px)').matches,()=>false);
 const open=fallback??snapshot==='open';
 function toggle(value:boolean){try{localStorage.setItem(key,value?'open':'closed');setFallback(null);window.dispatchEvent(new Event('statlane:chat-dock'));}catch{setFallback(value);}}
 function close(){toggle(false);requestAnimationFrame(()=>launcher.current?.focus());}
 useEffect(()=>{if(!open)return;const el=panel.current;if(!el)return;const previous=document.body.style.overflow;if(mobile){el.showModal();document.body.style.overflow='hidden';}else el.show();return()=>{el.close();if(mobile)document.body.style.overflow=previous;};},[open,mobile]);
 if(snapshot===null)return null;
 return createPortal(<div className={styles.root} data-community-chat={open?'open':'closed'}>{!open&&<button ref={launcher} className={styles.launcher} aria-label="Abrir chat de la comunidad" aria-expanded={false} aria-controls="statistics-community-chat" onClick={()=>toggle(true)}><MessageCircle size={21}/><span>Chat de comunidad</span></button>}{open&&<dialog ref={panel} id="statistics-community-chat" className={styles.panel} aria-labelledby="statistics-chat-title" onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{if(e.key==='Escape'&&e.target instanceof Element&&e.target.closest('dialog')===panel.current){e.preventDefault();close();}}}><header><div><MessageCircle size={21}/><span><strong id="statistics-chat-title">Comunidad Statlane</strong><small>Conversá mientras analizás</small></span></div><Link href={'/comunidad?tab=chat&canal='+channel} aria-label="Abrir la comunidad completa" title="Abrir comunidad"><ArrowUpRight size={19}/></Link><button aria-label="Cerrar chat de la comunidad" onClick={close}><X size={21}/></button></header>{authenticated?<Chat key={accountScope} myId={accountScope} compact initialChannel={channel} initialDrafts={drafts} onChannelChange={setChannel} onDraftChange={(name,body)=>setDrafts(old=>({...old,[name]:body}))}/>:<div className={styles.signin}><MessageCircle size={32}/><h2>Sumate a la conversación</h2><p>Ingresá para hablar con la comunidad mientras consultás las estadísticas.</p><Link href="/login?return_to=%2F%3Fview%3Dmarkets">Iniciar sesión</Link><Link className={styles.explore} href="/comunidad">Ver comunidad</Link></div>}</dialog>}</div>,document.body);
}
