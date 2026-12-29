'use client';
import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {usePathname} from 'next/navigation';
import {readHomeReturn,type HomeReturn} from '../../lib/home-return';
import {useContinuityScope} from '../local-continuity';
export default function useHomeReturn(ready:boolean){
 const scope=useContinuityScope(),path=usePathname(),key='statlane:home-return:v1:'+scope,leaving=useRef(false),[returned,setReturned]=useState<{scope:string;id:string}|null>(null);
 useEffect(()=>{
  if(!ready||path!=='/inicio')return;
  leaving.current=false;
  let cancelled=false,restoring=false,interrupted=false,frame=0,settle:ReturnType<typeof setTimeout>|undefined;
  let timer:ReturnType<typeof setTimeout>|undefined=setTimeout(()=>setReturned(null),1800);
  const position=(card:HTMLElement,entry:HomeReturn)=>{
   const top=entry.offset===undefined?entry.scroll:card.getBoundingClientRect().top+scrollY-entry.offset;
   window.scrollTo({top:Math.max(0,Math.min(top,Math.max(0,document.documentElement.scrollHeight-innerHeight))),behavior:'instant'});
   const rect=card.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)card.scrollIntoView({block:'center',behavior:'instant'});
  };
  const restore=()=>{
   if(leaving.current||restoring)return;
   let raw:string|null=null;try{raw=sessionStorage.getItem(key);}catch{return;}
   const entry=readHomeReturn(raw);if(!entry)return;
   restoring=true;interrupted=false;
   void document.fonts.ready.then(()=>{
    if(cancelled)return;
    frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
     if(cancelled||leaving.current)return;
     const card=document.querySelector<HTMLElement>('[data-home-player="'+entry.player+'"]');
     if(!card){try{sessionStorage.removeItem(key);}catch{}restoring=false;return;}
     if(!interrupted){position(card,entry);card.querySelector<HTMLElement>('[data-home-analysis]')?.focus({preventScroll:true});}
     // History can settle after the first layout. Preserve the card's viewport
     // position, and stop correcting as soon as the user interacts.
     settle=setTimeout(()=>{
      if(cancelled||leaving.current||!card.isConnected)return;
      if(!interrupted)position(card,entry);
      try{sessionStorage.removeItem(key);}catch{}
      restoring=false;setReturned({scope,id:entry.player});clearTimeout(timer);timer=setTimeout(()=>setReturned(null),1800);
     },120);
    });});
   });
  };
  const back=()=>{leaving.current=false;restore();},stop=()=>{interrupted=true;};
  restore();window.addEventListener('pageshow',back);window.addEventListener('popstate',back);
  window.addEventListener('wheel',stop,{passive:true});window.addEventListener('touchstart',stop,{passive:true});window.addEventListener('pointerdown',stop,{passive:true});window.addEventListener('keydown',stop);
  return()=>{cancelled=true;cancelAnimationFrame(frame);clearTimeout(timer);clearTimeout(settle);window.removeEventListener('pageshow',back);window.removeEventListener('popstate',back);window.removeEventListener('wheel',stop);window.removeEventListener('touchstart',stop);window.removeEventListener('pointerdown',stop);window.removeEventListener('keydown',stop);};
 },[ready,key,path,scope]);
 function remember(event:MouseEvent<HTMLElement>){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;
  const link=event.target.closest<HTMLAnchorElement>('a[data-home-analysis]'),card=link?.closest<HTMLElement>('[data-home-player]'),id=card?.dataset.homePlayer;
  if(!link||!id||link.target==='_blank')return;
  leaving.current=true;
  try{sessionStorage.setItem(key,JSON.stringify({player:id,scroll:window.scrollY,offset:card!.getBoundingClientRect().top,at:Date.now()}));}catch{}
 }
 return {remember,returnedId:returned?.scope===scope?returned.id:null};
}
