'use client';
import {Children,cloneElement,useEffect,type ReactElement,type ReactNode} from 'react';
const eventName='statlane:portrait-navigation';
const portraitKey=(id:string,market:string)=>id+':'+market;
export default function PlayerPortraitTransition({id,market,children}:{id:string;market:string;children:ReactNode}){
 return cloneElement(Children.only(children) as ReactElement<{'data-player-portrait'?:string}>,{'data-player-portrait':portraitKey(id,market)});
}
export function startPlayerPortrait(id:string,market:string){
 window.dispatchEvent(new CustomEvent(eventName,{detail:portraitKey(id,market)}));
}
/** A temporary visual bridge; navigation and data requests never wait for the animation. */
export function PlayerPortraitMotion(){
 useEffect(()=>{
  let cancel=()=>{};
  const begin=(event:Event)=>{
   cancel();if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||typeof Element.prototype.animate!=='function')return;
   const key=(event as CustomEvent<string>).detail;if(typeof key!=='string')return;
   const source=document.querySelector<HTMLElement>('.catalog-photo[data-player-portrait="'+CSS.escape(key)+'"]'),image=source?.querySelector('img');
   if(!source||!image?.complete||!image.naturalWidth)return;
   const from=source.getBoundingClientRect();if(from.bottom<0||from.top>innerHeight)return;
   const flight=document.createElement('div'),copy=document.createElement('img');flight.className='portrait-flight';flight.setAttribute('aria-hidden','true');copy.src=image.currentSrc||image.src;copy.alt='';flight.appendChild(copy);
   Object.assign(flight.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});document.body.appendChild(flight);
   let animation:Animation|undefined,finished=false;const observer=new MutationObserver(land);
   const timer=window.setTimeout(cleanup,1100);
   function cleanup(){if(finished)return;finished=true;clearTimeout(timer);observer.disconnect();animation?.cancel();flight.remove();}
   function land(){
    const target=document.querySelector<HTMLElement>('.editorial-portrait[data-player-portrait="'+CSS.escape(key)+'"]');if(!target||animation)return;
    const to=target.getBoundingClientRect();if(!to.width||!to.height)return;observer.disconnect();
    animation=flight.animate([{transform:'translate(0,0) scale(1,1)',opacity:1},{transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scale('+(to.width/from.width)+','+(to.height/from.height)+')',opacity:0}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)',fill:'forwards'});void animation.finished.then(cleanup,cleanup);
   }
   observer.observe(document.body,{childList:true,subtree:true});cancel=cleanup;land();
  };
  window.addEventListener(eventName,begin);return()=>{window.removeEventListener(eventName,begin);cancel();};
 },[]);
 return null;
}
