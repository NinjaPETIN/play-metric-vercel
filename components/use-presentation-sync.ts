'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {visualPatch,queuedVisualPatch,type VisualPreferences} from '../lib/experience-continuity';
export function usePresentationSync(scope:string,apply:(patch:Partial<VisualPreferences>)=>void,readLocal:()=>string|null){
 const [status,setStatus]=useState<'local'|'loading'|'saved'|'error'>(scope==='guest'?'local':'loading');
 const pending=useRef<Partial<VisualPreferences>>({}),run=useRef<()=>void>(()=>{});
 const queueKey='statlane:presentation-pending:v1:'+scope;
 const save=useCallback((patch:Partial<VisualPreferences>)=>{const valid=visualPatch(patch);if(scope==='guest'||!valid)return;try{pending.current={...queuedVisualPatch(localStorage.getItem(queueKey)),...pending.current,...valid};localStorage.setItem(queueKey,JSON.stringify({patch:pending.current,at:Date.now()}));}catch{pending.current={...pending.current,...valid};}run.current();},[scope,queueKey]);
 useEffect(()=>{
  if(scope==='guest')return;
  let alive=true,inflight=false,initialized=false,controller:AbortController|undefined;
  async function request(patch?:Partial<VisualPreferences>){controller=new AbortController();const r=await fetch('/api/account/presentation',{cache:'no-store',...(patch?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)}:{}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});if(!r.ok)throw Error();const data=await r.json() as {preferences:unknown};if(data.preferences===null)return null;const valid=visualPatch(data.preferences);if(!valid)throw Error();return valid;}
  async function sync(){
   if(!alive||inflight||document.visibilityState==='hidden')return;inflight=true;try{pending.current={...queuedVisualPatch(localStorage.getItem(queueKey)),...pending.current};}catch{}
   try{
    setStatus('loading');
    if(!initialized){const remote=await request();if(!alive)return;if(remote)apply({...remote,...pending.current});else{try{const local=JSON.parse(readLocal()??'null');if(local){const valid=visualPatch({density:local.density,text:local.text,palette:local.palette});if(valid)pending.current={...valid,...pending.current};}}catch{}}initialized=true;}
    while(alive&&Object.keys(pending.current).length){const patch=pending.current;pending.current={};try{const remote=await request(patch);if(!alive)return;try{const remaining={...queuedVisualPatch(localStorage.getItem(queueKey))};for(const field of Object.keys(patch) as (keyof VisualPreferences)[])if(remaining[field]===patch[field])delete remaining[field];pending.current={...remaining,...pending.current};if(Object.keys(pending.current).length)localStorage.setItem(queueKey,JSON.stringify({patch:pending.current,at:Date.now()}));else localStorage.removeItem(queueKey);}catch{}if(remote)apply({...remote,...pending.current});}catch(e){pending.current={...patch,...pending.current};throw e;}}
    if(alive)setStatus('saved');
   }catch{if(alive)setStatus('error');}finally{inflight=false;}
  }
  run.current=()=>void sync();const start=setTimeout(()=>void sync(),0),retry=setInterval(()=>{if(Object.keys(pending.current).length||!initialized)void sync();},30000);
  const resume=()=>{if(document.visibilityState==='visible'){initialized=false;void sync();}};
  document.addEventListener('visibilitychange',resume);window.addEventListener('online',resume);
  return()=>{alive=false;controller?.abort();clearTimeout(start);clearInterval(retry);document.removeEventListener('visibilitychange',resume);window.removeEventListener('online',resume);run.current=()=>{};};
 },[scope,apply,readLocal,queueKey]);
 return {status,save,retry:()=>run.current()};
}
