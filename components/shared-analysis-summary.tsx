'use client';
import {useState} from 'react';
import {Check,GitBranch,Link2} from 'lucide-react';
import type {Market} from '../lib/analytics';
import {markets} from '../lib/analytics';
export default function SharedAnalysisSummary({market,line,side,sample,period,venue,opponent,context,onStart}:{context:string;market:Market;line:number;side:string;sample:number;period:string;venue:string;opponent:string;onStart:()=>void}){
 const [hidden,setHidden]=useState(false),[summary]=useState({market,line,side,sample,period,venue,opponent,context});
 function close(){const q=new URL(location.href);q.searchParams.delete('shared');history.replaceState(history.state,'',q.pathname+q.search+q.hash);setHidden(true);}
 if(hidden)return null;
 return <section className="shared-analysis-summary" aria-label="Selección compartida"><div className="shared-analysis-heading"><Link2 size={20}/><span><small>ANÁLISIS COMPARTIDO</small><strong>Esta es la selección que recibiste.</strong></span></div><div className="shared-analysis-facts"><span>{markets[summary.market]}</span><span>{summary.side==='under'?'Menos de':'Más de'} {summary.line.toLocaleString('es-AR')}</span><span>{summary.sample} PJ</span><span>{summary.period}</span><span>{summary.venue==='all'?'Todas las localías':summary.venue==='home'?'Local':'Visitante'}</span><span>{summary.opponent==='all'?'Todos los rivales':'vs. '+summary.opponent}</span><span>{summary.context}</span></div><div><button type="button" className="button" onClick={close}><Check size={16}/>Conservar selección</button><button type="button" className="button subtle" onClick={()=>{onStart();close();}}><GitBranch size={16}/>Empezar mi análisis</button></div></section>;
}
