'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
export default function MoreAnalysisActions({children}:{children:ReactNode}){
 const root=useRef<HTMLDetailsElement>(null),trigger=useRef<HTMLElement>(null);
 useEffect(()=>{const outside=(event:PointerEvent)=>{if(root.current?.open&&!root.current.contains(event.target as Node)&&!document.querySelector('dialog[open]'))root.current.open=false;};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 return <details ref={root} className="more-analysis-actions" onKeyDown={event=>{if(event.key==='Escape'&&!document.querySelector('dialog[open]')){event.stopPropagation();event.preventDefault();if(root.current)root.current.open=false;trigger.current?.focus({preventScroll:true});}}}><summary ref={trigger}>Más opciones <ChevronDown size={16} aria-hidden="true"/></summary><div className="more-analysis-panel">{children}</div></details>;
}
