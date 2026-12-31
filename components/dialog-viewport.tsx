'use client';
import {useEffect} from 'react';
/** Follow the usable viewport when a phone keyboard opens, without React renders. */
export default function DialogViewport(){
 useEffect(()=>{
  const viewport=window.visualViewport;if(!viewport)return;
  let frame=0;
  const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
   const active=document.activeElement,editing=active instanceof HTMLTextAreaElement||active instanceof HTMLInputElement&&!['checkbox','radio','range','button','submit'].includes(active.type);
   document.documentElement.dataset.keyboardOpen=String(editing&&innerHeight-viewport.height>140);
   document.documentElement.style.setProperty('--dialog-viewport-height',viewport.height+'px');
   document.documentElement.style.setProperty('--dialog-bottom',Math.max(12,innerHeight-viewport.height-viewport.offsetTop+12)+'px');
  });};
  update();document.addEventListener('focusin',update);document.addEventListener('focusout',update);viewport.addEventListener('resize',update);viewport.addEventListener('scroll',update);
  return()=>{document.removeEventListener('focusin',update);document.removeEventListener('focusout',update);delete document.documentElement.dataset.keyboardOpen;cancelAnimationFrame(frame);viewport.removeEventListener('resize',update);viewport.removeEventListener('scroll',update);document.documentElement.style.removeProperty('--dialog-viewport-height');document.documentElement.style.removeProperty('--dialog-bottom');};
 },[]);
 return null;
}
