'use client';

import {useEffect} from 'react';

const revealSelector='[data-craft-reveal],[data-product-panel],.pricing-tier,.account-data-card,.admin-panel';
const easing='cubic-bezier(.22,1,.36,1)';

/** Decoration is progressive: content is visible before JavaScript and after cancellation. */
export default function DesignMotion(){
 useEffect(()=>{
  if(typeof IntersectionObserver==='undefined')return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const desktop=matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine)');
  const visited=new WeakSet<Element>(),running=new Map<Element,Animation>();
  let frame=0,depthRoot:HTMLElement|null=null;
  const stop=()=>{for(const animation of running.values())animation.cancel();running.clear();};
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const element=entry.target as HTMLElement;observer.unobserve(element);
    if(reduced.matches||document.hidden||element.contains(document.activeElement)||typeof element.animate!=='function')continue;
    const kind=element.dataset.craftReveal,quiet=kind==='data'||kind==='access'||kind==='lead';
    const delay=Math.min(3,Math.max(0,Number(element.dataset.craftOrder)||0))*45;
    const animation=element.animate([
     {opacity:quiet ? .82 : .6,transform:quiet?'none':'translateY(10px)'},
     {opacity:1,transform:'none'}
    ],{duration:quiet?180:360,delay,easing});
    running.set(element,animation);
    void animation.finished.then(()=>running.delete(element),()=>running.delete(element));
   }
  },{threshold:.08,rootMargin:'0px 0px -20px 0px'});
  const register=(root:Element|Document)=>{
   const elements=[...(root instanceof Element&&root.matches(revealSelector)?[root]:[]),...root.querySelectorAll(revealSelector)];
   for(const element of elements)if(!visited.has(element)){visited.add(element);if(!reduced.matches)observer.observe(element);}
   if(!depthRoot?.isConnected)depthRoot=document.querySelector<HTMLElement>('[data-craft-depth]');
  };
  const depth=()=>{
   frame=0;if(!depthRoot?.isConnected||document.hidden)return;
   if(reduced.matches||!desktop.matches){depthRoot.style.removeProperty('--craft-depth');return;}
   const bounds=depthRoot.getBoundingClientRect();if(bounds.bottom<=0||bounds.top>=innerHeight)return;
   depthRoot.style.setProperty('--craft-depth',Math.max(-10,Math.min(24,-bounds.top*.045)).toFixed(2)+'px');
  };
  const scroll=()=>{if(!frame&&depthRoot&&!reduced.matches&&desktop.matches)frame=requestAnimationFrame(depth);};
  const preference=()=>{stop();depth();};
  const visibility=()=>{if(document.hidden)stop();};
  const focus=(event:FocusEvent)=>{for(const [element,animation] of running)if(event.target instanceof Node&&element.contains(event.target)){animation.cancel();running.delete(element);}};
  register(document);
  const mutations=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node instanceof Element)register(node);});
  mutations.observe(document.body,{childList:true,subtree:true});
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',scroll,{passive:true});
  reduced.addEventListener('change',preference);desktop.addEventListener('change',preference);
  document.addEventListener('visibilitychange',visibility);document.addEventListener('focusin',focus);
  return()=>{observer.disconnect();mutations.disconnect();cancelAnimationFrame(frame);stop();depthRoot?.style.removeProperty('--craft-depth');window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);reduced.removeEventListener('change',preference);desktop.removeEventListener('change',preference);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('focusin',focus);};
 },[]);
 return null;
}
