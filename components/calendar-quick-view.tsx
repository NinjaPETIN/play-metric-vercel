'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {ChevronLeft,ChevronRight,X} from 'lucide-react';
import {useResearchCompact} from './editorial/data';

export default function CalendarQuickView({open,onClose,title,onPrevious,onNext,children}:{open:boolean;onClose:()=>void;title:string;onPrevious?:()=>void;onNext?:()=>void;children:ReactNode}){
 const compact=useResearchCompact(1100),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const node=dialog.current;if(!compact||!open||!node)return;node.showModal();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=overflow;};},[compact,open]);
 const header=<header className="calendar-quick-heading"><div><span>VISTA RÁPIDA</span><h2>{title}</h2></div><div><button type="button" className="icon" aria-label="Partido anterior en vista rápida" disabled={!onPrevious} onClick={onPrevious}><ChevronLeft size={18}/></button><button type="button" className="icon" aria-label="Partido siguiente en vista rápida" disabled={!onNext} onClick={onNext}><ChevronRight size={18}/></button>{compact&&<button autoFocus type="button" className="icon" aria-label="Cerrar vista rápida" onClick={onClose}><X size={19}/></button>}</div></header>;
 return compact?<dialog id="calendar-quick-view" ref={dialog} className="calendar-quick-dialog" aria-label={'Vista rápida: '+title} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget){const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)onClose();}}}>{header}<div className="calendar-quick-body">{open&&children}</div></dialog>:<aside id="calendar-quick-view" className="calendar-quick-panel" aria-label="Vista rápida del partido">{header}<div className="calendar-quick-body">{children}</div></aside>;
}
