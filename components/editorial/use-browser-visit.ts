'use client';
import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {decodeBrowserVisit,readBrowserVisit,savedBrowserPath,type BrowserVisit} from '../../lib/browser-visit';
import type {BrowserMode} from '../../lib/player-browser';
import {useContinuityScope} from '../local-continuity';
const eventName='statlane:browser-visit';
export function useBrowserVisit(mode:BrowserMode,search:string,ready:boolean){
 const scope=useContinuityScope(),key='statlane:browser-visit:v1:'+scope+':'+mode,url=(mode==='radar'?'/radar':mode==='comparison'?'/comparador':'/explorar')+search;
 const [fallback,setFallback]=useState<{key:string;value:string}|null>(null),restored=useRef(false);
 const get=useCallback(()=>{try{const raw=sessionStorage.getItem(key);return readBrowserVisit(raw,url)?raw:null;}catch{return null;}},[key,url]);
 const listen=useCallback((notify:()=>void)=>{const listener=(event:Event)=>{if((event as CustomEvent).detail===key)notify();};window.addEventListener(eventName,listener);return()=>window.removeEventListener(eventName,listener);},[key]);
 const raw=useSyncExternalStore(listen,get,()=>null);
 const local=fallback?.key===key?fallback.value:null,visit=decodeBrowserVisit(local??raw,url),defaults:BrowserVisit={url,at:0,limit:mode==='radar'?8:40,selected:[],compact:false,scroll:0};
 useEffect(()=>{restored.current=false;if(location.search)return;try{const saved=savedBrowserPath(sessionStorage.getItem(key),mode);if(saved&&saved!==location.pathname){history.replaceState(history.state,'',saved);window.dispatchEvent(new Event('statlane:player-browser-change'));}}catch{}},[key,mode]);
 function update(patch:Partial<Pick<BrowserVisit,'limit'|'selected'|'compact'|'scroll'|'active'>>,nextUrl=url){
  const next=JSON.stringify({...readBrowserVisit(local??get(),url)??defaults,...patch,url:nextUrl,at:Date.now()});
  try{sessionStorage.setItem(key,next);setFallback(null);window.dispatchEvent(new CustomEvent(eventName,{detail:key}));}catch{setFallback({key,value:next});}
 }
 const scroll=visit?.scroll??0;
 useEffect(()=>{
  if(!ready||restored.current||location.search!==search)return;
  restored.current=true;
  if(scroll<=0)return;
  const previous=history.scrollRestoration;history.scrollRestoration='manual';
  const frame=requestAnimationFrame(()=>window.scrollTo({top:scroll,behavior:'instant'}));
  return()=>{cancelAnimationFrame(frame);history.scrollRestoration=previous;};
 },[ready,scroll,search]);
 return {visit:visit??defaults,update,remember:()=>update({scroll:window.scrollY})};
}
