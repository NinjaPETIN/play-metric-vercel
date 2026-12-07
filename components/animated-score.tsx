'use client';
import {useEffect,useRef} from 'react';

/** Animate an actual score update, never the initial result or a polling refresh. */
export default function AnimatedScore({value,enabled=true}:{value:number|null;enabled?:boolean}){
 const node=useRef<HTMLSpanElement>(null),previous=useRef(value);
 useEffect(()=>{
  const old=previous.current;previous.current=value;
  if(old===null||value===null||old===value||!enabled||document.visibilityState==='hidden'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const animation=node.current?.animate?.([{transform:'translateY(3px)',opacity:.45,backgroundColor:value>old?'var(--score-flash)':'transparent'},{transform:'translateY(0)',opacity:1,backgroundColor:'transparent'}],{duration:520,easing:'cubic-bezier(.2,.7,.2,1)'});
  return()=>animation?.cancel();
 },[value,enabled]);
 return <span ref={node} className="score-value">{value??'—'}</span>;
}
