'use client';
import {analyze,type Game,type Market} from '../lib/analytics';
import {useReadingPreferences} from './reading-preferences';
const number=new Intl.NumberFormat('es-AR',{maximumFractionDigits:1});
export default function ProfileFocus({games,market,line,side}:{games:Game[];market:Market;line:number;side:'over'|'under'}){
 const {reduced}=useReadingPreferences(),sample=analyze(games,market,line,side),played=games.filter(g=>g.played&&g.minutes>0),minutes=played.length?played.reduce((sum,g)=>sum+g.minutes,0)/played.length:null;
 const fmt=(value:number|null)=>value===null?'—':number.format(value);
 return <section className="research-summary" aria-label="Tu análisis de un vistazo">
  <div className="research-kpis">
   {!reduced&&<div className="research-kpi-rate"><small>Cumplimiento</small><strong>{sample.rate===null?'—':Math.round(sample.rate*100)+'%'}</strong><span>{sample.hits}/{sample.n} PJ</span></div>}
   <div><small>Promedio</small><strong>{fmt(sample.average)}</strong><span>{sample.n} PJ</span></div>
   <div><small>Mediana</small><strong>{fmt(sample.median)}</strong><span>Valor central</span></div>
   <div><small>Minutos</small><strong>{fmt(minutes)}</strong><span>Por partido</span></div>
  </div>
  {sample.n>0&&sample.n<10&&<span className="research-small-sample">Muestra corta · {sample.n} PJ</span>}
 </section>;
}
