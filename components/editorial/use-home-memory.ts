'use client';
import {useCallback,useState,useSyncExternalStore} from 'react';
import {useContinuityScope} from '../local-continuity';
const eventName='statlane:home-memory';
export default function useHomeMemory(name:string,max=100){
 const scope=useContinuityScope(),key='statlane:home:v1:'+scope+':'+name,[fallback,setFallback]=useState<{key:string;raw:string|null}|null>(null);
 const get=useCallback(()=>{try{const raw=localStorage.getItem(key);return raw&&raw.length<=max?raw:null;}catch{return null;}},[key,max]);
 const subscribe=useCallback((notify:()=>void)=>{const local=(e:Event)=>{if((e as CustomEvent).detail===key)notify();},remote=(e:StorageEvent)=>{if(e.key===key||e.key===null)notify();};window.addEventListener(eventName,local);window.addEventListener('storage',remote);return()=>{window.removeEventListener(eventName,local);window.removeEventListener('storage',remote);};},[key]);
 const raw=useSyncExternalStore(subscribe,get,()=>null),store=useCallback((value:string|null)=>{if(value!==null&&value.length>max)return;try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);setFallback(null);window.dispatchEvent(new CustomEvent(eventName,{detail:key}));}catch{setFallback({key,raw:value});}},[key,max]);
 return [fallback?.key===key?fallback.raw:raw,store] as const;
}
