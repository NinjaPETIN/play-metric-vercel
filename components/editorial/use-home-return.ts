'use client';
import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {usePathname} from 'next/navigation';
import {readHomeReturn} from '../../lib/home-return';
import {useContinuityScope} from '../local-continuity';
export default function useHomeReturn(ready:boolean){
 const scope=useContinuityScope(),path=usePathname(),key='statlane:home-return:v1:'+scope,leaving=useRef(false),[returned,setReturned]=useState<{scope:string;id:string}|null>(null);
 useEffect(()=>{if(!ready||path!=='/inicio')return;leaving.current=false;let cancelled=false,restoring=false,frame=0,timer:ReturnType<typeof setTimeout>|undefined;
  timer=setTimeout(()=>setReturned(null),1800);const restore=()=>{if(leaving.current||restoring)return;let raw:string|null=null;try{raw=sessionStorage.getItem(key);}catch{return;}const entry=readHomeReturn(raw);if(!entry)return;restoring=true;
   void document.fonts.ready.then(()=>{if(cancelled)return;frame=requestAnimationFrame(()=>{if(cancelled||leaving.current)return;const card=document.querySelector<HTMLElement>('[data-home-player="'+entry.player+'"]');try{sessionStorage.removeItem(key);}catch{}if(!card)return;window.scrollTo({top:Math.min(entry.scroll,Math.max(0,document.documentElement.scrollHeight-innerHeight)),behavior:'instant'});const rect=card.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)card.scrollIntoView({block:'center',behavior:'instant'});card.querySelector<HTMLElement>('[data-home-analysis]')?.focus({preventScroll:true});setReturned({scope,id:entry.player});restoring=false;clearTimeout(timer);timer=setTimeout(()=>setReturned(null),1800);});});
  };
  const back=()=>{leaving.current=false;restore();};restore();window.addEventListener('pageshow',back);window.addEventListener('popstate',back);return()=>{cancelled=true;cancelAnimationFrame(frame);clearTimeout(timer);window.removeEventListener('pageshow',back);window.removeEventListener('popstate',back);};
 },[ready,key,path,scope]);
 function remember(event:MouseEvent<HTMLElement>){if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;const link=event.target.closest<HTMLAnchorElement>('a[data-home-analysis]'),card=link?.closest<HTMLElement>('[data-home-player]'),id=card?.dataset.homePlayer;if(!link||!id||link.target==='_blank')return;leaving.current=true;try{sessionStorage.setItem(key,JSON.stringify({player:id,scroll:window.scrollY,at:Date.now()}));}catch{}}
 return {remember,returnedId:returned?.scope===scope?returned.id:null};
}
