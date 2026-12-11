'use client';
import {useRef} from 'react';
import {X,SlidersHorizontal} from 'lucide-react';
import {markets,type Market} from '../lib/analytics';
import type {AnalysisSelection} from '../lib/analysis-selection';
import {useReadingPreferences} from './reading-preferences';

export default function AnalysisContextChips({market,line,side,size,venue,opponent,minutes,selection,teammateName,onClear,onSelection,onEdit,onResetReference,compact=false}:{compact?:boolean;market:Market;line:number;side:'over'|'under';size:number;venue:string;opponent:string;minutes:number;selection:AnalysisSelection;teammateName?:string;onClear:(key:'venue'|'opponent'|'minutes'|'period')=>void;onSelection:(selection:AnalysisSelection)=>void;onEdit:()=>void;onResetReference?:()=>void}){
 const {reduced}=useReadingPreferences(),root=useRef<HTMLDivElement>(null);
 const remove=(action:()=>void)=>{action();requestAnimationFrame(()=>{const target=root.current??document.querySelector<HTMLElement>('.research-player [data-line-editor]');target?.focus({preventScroll:true});});};
 const conditions=[
  ...(!compact&&size?[{label:'Últimos '+size,clear:()=>onClear('period')}]:[]),
  ...(venue!=='all'?[{label:venue==='home'?'Local':'Visitante',clear:()=>onClear('venue')}]:[]),
  ...(opponent!=='all'?[{label:'vs. '+opponent,clear:()=>onClear('opponent')}]:[]),
  ...(minutes>0?[{label:'Mín. '+minutes+' min',clear:()=>onClear('minutes')}]:[]),
  ...(selection.teammate?[{label:(selection.mode==='with'?'Con ':'Sin ')+(teammateName??'compañero'),clear:()=>onSelection({...selection,teammate:'',sample:[]})}]:[]),
  ...(selection.excluded.length?[{label:selection.excluded.length+' excluidos',clear:()=>onSelection({...selection,excluded:[]})}]:[]),
  ...(selection.sample.length?[{label:'Tramo seleccionado',clear:()=>onSelection({...selection,sample:[]})}]:[])
 ];
 const reference=(side==='over'?'Más de ':'Menos de ')+line.toLocaleString('es-AR',{maximumFractionDigits:1});
 if(compact&&!conditions.length)return null;
 return <div ref={root} className="analysis-context-chips" role="group" aria-label="Filtros activos del análisis" tabIndex={-1}>
  {!compact&&!reduced&&<div className="analysis-reference-chip"><button type="button" title="Editar línea de referencia" aria-label={'Editar referencia: '+reference+' '+markets[market]} onClick={onEdit}><SlidersHorizontal size={13} aria-hidden="true"/><span>{reference}</span></button>{onResetReference&&<button type="button" aria-label="Restablecer línea personalizada" onClick={()=>remove(onResetReference)}><X size={13} aria-hidden="true"/></button>}</div>}
  {!compact&&!size&&<span className="analysis-all-history">Todo el historial</span>}
  {conditions.map(condition=><button type="button" key={condition.label} title={'Quitar filtro: '+condition.label} aria-label={'Quitar filtro: '+condition.label} onClick={()=>remove(condition.clear)}><span>{condition.label}</span><X size={13} aria-hidden="true"/></button>)}
 </div>;
}
