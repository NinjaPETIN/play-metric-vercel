'use client';
import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {Gift,Sparkles,X} from 'lucide-react';
import {promotionActive,type PublicCommercial} from '../lib/commercial-settings';
const holidayKey='statlane:holiday:hidden',promotionKey='statlane:promotion:hidden';
const Context=createContext<{commercial:PublicCommercial|null;hidden:boolean;toggle:()=>void}>({commercial:null,hidden:false,toggle:()=>{}});
export const useSeasonalExperience=()=>useContext(Context);
export function HolidayToggle(){const {commercial,hidden,toggle}=useSeasonalExperience();return commercial?.holiday?<button type="button" className="holiday-preference" aria-pressed={!hidden} onClick={toggle}><Sparkles size={15}/>{hidden?'Activar estilo navideño':'Ocultar decoración navideña'}</button>:null;}
export default function SeasonalExperience({initial,children}:{initial:PublicCommercial;children:ReactNode}){
 const [commercial,setCommercial]=useState(initial),[hidden,setHidden]=useState(false),[dismissed,setDismissed]=useState('');
 useEffect(()=>{const restore=()=>{try{setHidden(localStorage.getItem(holidayKey)==='1');setDismissed(localStorage.getItem(promotionKey)??'');}catch{}};restore();window.addEventListener('storage',restore);return()=>window.removeEventListener('storage',restore);},[]);
 useEffect(()=>{document.documentElement.dataset.holiday=commercial.holiday&&!hidden?'christmas':'off';return()=>{delete document.documentElement.dataset.holiday;};},[commercial.holiday,hidden]);
 useEffect(()=>{let active=true;const refresh=()=>{if(document.visibilityState!=='visible')return;void fetch('/api/promotions',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<PublicCommercial>;}).then(value=>{if(active&&typeof value.holiday==='boolean')setCommercial(value);}).catch(()=>{});};const timer=setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);window.addEventListener('statlane:commercial-updated',refresh);return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('statlane:commercial-updated',refresh);};},[]);
 useEffect(()=>{const ends=Date.parse(commercial.promotion?.endsAt??'');if(!Number.isFinite(ends))return;let timer:ReturnType<typeof setTimeout>;const expire=()=>{const remaining=ends-Date.now();if(remaining<=0){setCommercial(old=>({...old,promotion:null}));return;}timer=setTimeout(expire,Math.min(remaining,2147483000));};expire();return()=>clearTimeout(timer);},[commercial.promotion]);
 const value=useMemo(()=>({commercial,hidden,toggle:()=>setHidden(old=>{try{localStorage.setItem(holidayKey,old?'0':'1');}catch{}return !old;})}),[commercial,hidden]);
 const promo=commercial.promotion&&promotionActive(commercial.promotion)?commercial.promotion:null;
 return <Context.Provider value={value}>{promo&&dismissed!==promo.id&&<aside className="global-promotion" aria-label="Promoción vigente" aria-live="polite"><Gift size={20} aria-hidden="true"/><div><strong>{promo.title} · {promo.percent}% de descuento</strong>{promo.message&&<span>{promo.message}</span>}</div><a href="/planes">Ver beneficio <span aria-hidden="true">↗</span></a><button type="button" aria-label="Cerrar aviso de promoción" onClick={()=>{setDismissed(promo.id);try{localStorage.setItem(promotionKey,promo.id);}catch{}}}><X size={18}/></button></aside>}{children}</Context.Provider>;
}
