'use client';
import {createContext,useCallback,useContext,useState,useSyncExternalStore,type ReactNode} from 'react';
import {Focus,PanelsTopLeft} from 'lucide-react';
const Context=createContext({focused:false,toggle:()=>{}});
const subscribe=(notify:()=>void)=>{window.addEventListener('storage',notify);window.addEventListener('statlane:focus',notify);return()=>{window.removeEventListener('storage',notify);window.removeEventListener('statlane:focus',notify);};};
export function FocusModeProvider({scope,children}:{scope:string;children:ReactNode}){
 const key='statlane:focus:v1:'+scope,[fallback,setFallback]=useState<boolean|null>(null);
 const saved=useSyncExternalStore(subscribe,useCallback(()=>{try{return localStorage.getItem(key)==='on';}catch{return false;}},[key]),()=>false),focused=fallback??saved;
 function toggle(){const next=!focused;try{localStorage.setItem(key,next?'on':'off');setFallback(null);window.dispatchEvent(new Event('statlane:focus'));}catch{setFallback(next);}}
 return <Context value={{focused,toggle}}>{children}</Context>;
}
export const useFocusMode=()=>useContext(Context);
export function FocusModeToggle(){const {focused,toggle}=useFocusMode();return <button type="button" className="button subtle focus-toggle" aria-pressed={focused} onClick={toggle} title={focused?'Volver a la vista completa':'Concentrarte en las estadísticas'}>{focused?<PanelsTopLeft size={18}/>:<Focus size={18}/>}<span>{focused?'Vista completa':'Concentración'}</span></button>;}
