'use client';
import {useEffect,type RefObject} from 'react';
import {readNavigationPosition,type NavigationPosition} from '../lib/navigation-position';
export function useNavigationPosition(ref:RefObject<HTMLElement|null>,ready:boolean,scope:string){
 useEffect(()=>{
  if(!ready)return;
  const key='statlane:position:v1:'+scope;
  const main=ref.current;
  let writeFrame=0,frame=0,attempts=0,restored=false,stopped=false,leaving=false;
  const prior=history.scrollRestoration;
  history.scrollRestoration='manual';
  let saved:NavigationPosition|null=null;
  try{saved=readNavigationPosition(sessionStorage.getItem(key));}catch{}
  function save(){if(!restored||leaving)return;try{const internal=!!main&&main.scrollHeight>main.clientHeight+2&&/auto|scroll/.test(getComputedStyle(main).overflowY),top=internal?main!.getBoundingClientRect().top:0,bottom=internal?main!.getBoundingClientRect().bottom:innerHeight;const card=Array.from(main?.querySelectorAll<HTMLElement>('[data-position-key]')??[]).find(el=>{const r=el.getBoundingClientRect();return r.bottom>top&&r.top<bottom;});sessionStorage.setItem(key,JSON.stringify({windowY:window.scrollY,mainY:main?.scrollTop??0,at:Date.now(),...(card?{anchor:card.dataset.positionKey,offset:card.getBoundingClientRect().top-top}:{})}));}catch{}}
  function rememberNavigation(){save();leaving=true;cancelAnimationFrame(writeFrame);}
  function captureClick(event:MouseEvent){if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;save();const link=event.target instanceof Element?event.target.closest('a[href]'):null;if(link instanceof HTMLAnchorElement&&(!link.target||link.target==='_self')&&link.origin===location.origin&&link.pathname+link.search!==location.pathname+location.search){if(/^\/(jugadores|partidos|equipos)\//.test(link.pathname))try{sessionStorage.setItem('pm:return',location.pathname+location.search);}catch{}rememberNavigation();}}
  function scheduleSave(){if(!writeFrame)writeFrame=requestAnimationFrame(()=>{writeFrame=0;save();});}
  function restore(){
   if(stopped)return;
   const enough=!saved||(document.documentElement.scrollHeight-innerHeight>=saved.windowY-2&&(main?.scrollHeight??0)-(main?.clientHeight??0)>=saved.mainY-2);
   if(enough||attempts++>=180){if(saved){window.scrollTo({top:saved.windowY,behavior:'instant'});main?.scrollTo({top:saved.mainY,behavior:'instant'});if(saved.anchor&&saved.offset!==undefined){const anchor=Array.from(main?.querySelectorAll<HTMLElement>('[data-position-key]')??[]).find(el=>el.dataset.positionKey===saved!.anchor);if(anchor){const internal=!!main&&main.scrollHeight>main.clientHeight+2&&/auto|scroll/.test(getComputedStyle(main).overflowY),delta=anchor.getBoundingClientRect().top-(internal?main!.getBoundingClientRect().top:0)-saved.offset;if(internal)main!.scrollBy({top:delta,behavior:'instant'});else window.scrollBy({top:delta,behavior:'instant'});}}}restored=true;return;}
   frame=requestAnimationFrame(restore);
  }
  function stop(){stopped=true;restored=true;cancelAnimationFrame(frame);}
  function keyboardIntent(event:KeyboardEvent){if(['Tab','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))stop();}
  frame=requestAnimationFrame(restore);
  main?.addEventListener('scroll',scheduleSave,{passive:true});window.addEventListener('scroll',scheduleSave,{passive:true});window.addEventListener('pagehide',save);window.addEventListener('statlane:remember-position',rememberNavigation);
  document.addEventListener('click',captureClick,true);window.addEventListener('keydown',keyboardIntent);window.addEventListener('wheel',stop,{passive:true,once:true});window.addEventListener('touchstart',stop,{passive:true,once:true});
  return()=>{save();cancelAnimationFrame(frame);cancelAnimationFrame(writeFrame);main?.removeEventListener('scroll',scheduleSave);window.removeEventListener('scroll',scheduleSave);window.removeEventListener('pagehide',save);window.removeEventListener('statlane:remember-position',rememberNavigation);document.removeEventListener('click',captureClick,true);window.removeEventListener('keydown',keyboardIntent);window.removeEventListener('wheel',stop);window.removeEventListener('touchstart',stop);history.scrollRestoration=prior;};
 },[ref,ready,scope]);
}
