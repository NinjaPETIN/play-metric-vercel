'use client';
import {useEffect} from 'react';
import {readNavigationPosition} from '../lib/navigation-position';
const supported=new Set(['/mesa','/comparador','/seguimiento','/libreta','/comunidad']);
/** Back navigation only: explicit visits keep their normal starting point. */
export default function WorkspaceReturn({scope,path}:{scope:string;path:string}){
 useEffect(()=>{
  if(!supported.has(path))return;const root=document.getElementById('research-content');if(!root)return;
  let stopped=false,frame=0,timer=0;const saved=history.state?.statlaneWorkspaceReturn,url=location.pathname+location.search,position=saved?.scope===scope&&saved.url===url?readNavigationPosition(JSON.stringify(saved.position)):null;
  const stop=()=>{stopped=true;clearTimeout(timer);cancelAnimationFrame(frame);};
  const restore=()=>{if(stopped||!position)return;frame=requestAnimationFrame(()=>{if(stopped)return;const link=typeof saved.href==='string'?[...root.querySelectorAll<HTMLAnchorElement>('a[href]')].find(a=>a.href===saved.href&&a.getClientRects().length):null;const top=link&&Number.isFinite(saved.linkOffset)?link.getBoundingClientRect().top+scrollY-saved.linkOffset:position.windowY;window.scrollTo({top:Math.max(0,top),behavior:'instant'});link?.focus({preventScroll:true});});};
  const schedule=()=>{if(stopped)return;clearTimeout(timer);timer=window.setTimeout(restore,70);};
  const remember=(event:MouseEvent)=>{if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const a=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;if(!a||a.origin!==location.origin||a.target==='_blank'||a.download||a.pathname===location.pathname&&a.search===location.search)return;try{history.replaceState({...history.state,statlaneWorkspaceReturn:{scope,url:location.pathname+location.search,href:a.href,linkOffset:a.getBoundingClientRect().top,position:{windowY:scrollY,mainY:root.scrollTop,at:Date.now()}}},'',location.href);}catch{}};
  root.addEventListener('click',remember,true);window.addEventListener('wheel',stop,{passive:true});window.addEventListener('pointerdown',stop);window.addEventListener('keydown',stop);
  const resize=new ResizeObserver(schedule),mutations=new MutationObserver(schedule);if(position){resize.observe(root);mutations.observe(root,{childList:true,subtree:true});void document.fonts.ready.then(restore);}
  const expiry=window.setTimeout(stop,12000);
  return()=>{stop();clearTimeout(expiry);resize.disconnect();mutations.disconnect();root.removeEventListener('click',remember,true);window.removeEventListener('wheel',stop);window.removeEventListener('pointerdown',stop);window.removeEventListener('keydown',stop);};
 },[scope,path]);return null;
}
