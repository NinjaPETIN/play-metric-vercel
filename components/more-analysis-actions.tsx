'use client';
import {useCallback,useEffect,useRef,type ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
export default function MoreAnalysisActions({children}:{children:ReactNode}){
 const root=useRef<HTMLDetailsElement>(null),trigger=useRef<HTMLElement>(null),panel=useRef<HTMLDivElement>(null);
 const place=useCallback(()=>{
  if(!root.current?.open||!trigger.current||!panel.current)return;
  const bounds=trigger.current.getBoundingClientRect(),below=innerHeight-bounds.bottom-20,above=bounds.top-20;
  const upwards=below<Math.min(panel.current.scrollHeight,250)&&above>below;
  panel.current.dataset.placement=upwards?'above':'below';
  panel.current.style.maxHeight=Math.max(80,upwards?above:below)+'px';
 },[]);
 useEffect(()=>{window.addEventListener('resize',place);window.addEventListener('scroll',place,true);return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};},[place]);
 useEffect(()=>{const outside=(event:PointerEvent)=>{if(root.current?.open&&!root.current.contains(event.target as Node)&&!document.querySelector('dialog[open]'))root.current.open=false;};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 return <details ref={root} className="more-analysis-actions" onToggle={place} onKeyDown={event=>{
  const details=root.current;if(!details||document.querySelector('dialog[open]'))return;
  if(event.key==='Escape'){event.stopPropagation();event.preventDefault();if(root.current)root.current.open=false;trigger.current?.focus({preventScroll:true});return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key)||(event.target as Element).closest('input,select,textarea'))return;
  if(!details.open){if(event.target!==trigger.current||!event.key.startsWith('Arrow'))return;details.open=true;place();}
  const items=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]')??[]).filter(e=>e.getClientRects().length>0);if(!items.length)return;
  event.preventDefault();event.stopPropagation();const current=items.indexOf(document.activeElement as HTMLElement);
  const index=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(current+1)%items.length:current<=0?items.length-1:current-1;
  items[index].focus();
 }}><summary ref={trigger}>Más opciones <ChevronDown size={16} aria-hidden="true"/></summary><div ref={panel} className="more-analysis-panel" role="group" aria-label="Opciones del análisis">{children}</div></details>;
}
