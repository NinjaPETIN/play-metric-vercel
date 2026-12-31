'use client';
import {createContext,useCallback,useContext,useState,useSyncExternalStore,type Dispatch,type SetStateAction,type ReactNode} from 'react';
import {readDraft} from '../lib/experience-continuity';
const Scope=createContext('guest');
export function ContinuityScope({scope,children}:{scope:string;children:ReactNode}){return <Scope value={scope}>{children}</Scope>;}
export const useContinuityScope=()=>useContext(Scope);
const subscribe=(key:string,notify:()=>void)=>{const local=(event:Event)=>{if((event as CustomEvent<string>).detail===key)notify();},remote=(event:StorageEvent)=>{if(event.key===key||event.key===null)notify();};window.addEventListener('storage',remote);window.addEventListener('statlane:draft',local);return()=>{window.removeEventListener('storage',remote);window.removeEventListener('statlane:draft',local);};};
export function useLocalDraft(name:string,max=800,initial=''):[string,Dispatch<SetStateAction<string>>,boolean]{
 const scope=useContinuityScope(),key='statlane:draft:v1:'+scope+':'+name;
 const [fallback,setFallback]=useState<{key:string;text:string}|null>(null);
 const get=useCallback(()=>{try{return localStorage.getItem(key);}catch{return null;}},[key]);
 const listen=useCallback((notify:()=>void)=>subscribe(key,notify),[key]);
 const raw=useSyncExternalStore(listen,get,()=>null),value=fallback?.key===key?fallback.text:readDraft(raw,max)?.text??initial;
 const set:Dispatch<SetStateAction<string>>=next=>{const current=fallback?.key===key?fallback.text:readDraft(get(),max)?.text??initial,text=(typeof next==='function'?next(current):next).slice(0,max);try{localStorage.setItem(key,JSON.stringify({text,at:Date.now()}));setFallback(null);window.dispatchEvent(new CustomEvent('statlane:draft',{detail:key}));}catch{setFallback({key,text});}};
 return [value,set,fallback?.key!==key&&readDraft(raw,max)?.text===value];
}
export function DraftFeedback({text,stored,onDiscard}:{text:string;stored:boolean;onDiscard:()=>void}){return text?<div className="draft-feedback"><span role="status">{stored?'Borrador guardado en este dispositivo.':'Tu borrador aún no se guardó. Mantené esta página abierta.'}</span><button type="button" onClick={onDiscard}>Descartar borrador</button></div>:null;}
export function useChartSelection(key:string){
 const scope=useContinuityScope(),storageKey='statlane:chart:v1:'+scope+':'+key;
 const [fallback,setFallback]=useState<{key:string;value:string|null}|null>(null);
 const get=useCallback(()=>{try{return sessionStorage.getItem(storageKey);}catch{return null;}},[storageKey]);
 const listen=useCallback((notify:()=>void)=>subscribe(storageKey,notify),[storageKey]);
 const raw=useSyncExternalStore(listen,get,()=>null),selected=fallback?.key===storageKey?fallback.value:readDraft(raw,100)?.text??null;
 const select=useCallback((value:string|null)=>{try{if(value===null)sessionStorage.removeItem(storageKey);else sessionStorage.setItem(storageKey,JSON.stringify({text:value,at:Date.now()}));setFallback(null);window.dispatchEvent(new CustomEvent('statlane:draft',{detail:storageKey}));}catch{setFallback({key:storageKey,value});}},[storageKey]);
 return [selected,select] as const;
}
