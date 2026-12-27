'use client';
import {useState} from 'react';
import {ArrowLeft,ArrowRight} from 'lucide-react';
import type {Player} from '../../lib/data';
import {researchSummary,type ResearchSelection} from '../../lib/editorial-research';
import Portrait from '../catalog-table-portrait';
import {fmt,useResearchCompact} from './data';
import ui from './comparison.module.css';
export default function ResearchComparison({players,selection,active,onSelect}:{players:Player[];selection:ResearchSelection;active:string;onSelect:(id:string)=>void}){
 const compact=useResearchCompact(),[offset,setOffset]=useState(0),start=Math.min(offset,Math.max(0,players.length-2)),summaries=players.map(player=>({player,summary:researchSummary(player,selection)}));
 const rows=compact?summaries.slice(start,start+2):summaries,highestAverage=Math.max(...summaries.map(r=>r.summary.average??-Infinity)),highestRate=Math.max(...summaries.map(r=>r.summary.rate??-Infinity));
 return <section className={ui.panel} aria-label="Comparación de jugadores">
  <header><div><h2>Comparación</h2><span>{selection.last?'L'+selection.last:'Temporada'} · Mismos filtros</span></div>{compact&&players.length>2&&<div className={ui.pager}><button aria-label="Jugadores anteriores" disabled={start===0} onClick={()=>setOffset(Math.max(0,start-1))}><ArrowLeft size={17}/></button><span aria-live="polite">{start+1}–{Math.min(start+2,players.length)} / {players.length}</span><button aria-label="Jugadores siguientes" disabled={start+2>=players.length} onClick={()=>setOffset(start+1)}><ArrowRight size={17}/></button></div>}</header>
  <div className={ui.viewport} tabIndex={0} role="region" aria-label="Métricas comparadas"><table><caption className="sr-only">Promedio, línea, cumplimiento, minutos y partidos con los mismos filtros</caption><thead><tr><th scope="col">Jugador</th><th scope="col">Promedio</th><th scope="col">Línea</th><th scope="col">Cumple</th><th scope="col">Min / PJ</th><th scope="col">PJ</th></tr></thead><tbody>{rows.map(({player,summary:s})=><tr key={player.id} data-active={active===player.id}><th scope="row"><button aria-label={'Analizar a '+player.name} aria-pressed={active===player.id} onClick={()=>onSelect(player.id)}><Portrait id={player.id} name={player.name}/><span>{player.name}<small>{player.currentTeam??player.team}</small></span></button></th><td data-label="Promedio" data-leading={s.average!==null&&s.average===highestAverage} title={s.average===highestAverage?'Mayor promedio de esta selección':undefined}><b>{fmt(s.average)}</b></td><td data-label="Línea">{fmt(s.line)}</td><td data-label="Cumple" data-leading={s.rate!==null&&s.rate===highestRate} title={s.rate===highestRate?'Mayor frecuencia histórica de esta selección':undefined}><strong>{s.rate===null?'—':Math.round(s.rate*100)+'%'}</strong><small>{s.hits}/{s.n} PJ</small></td><td data-label="Min / PJ">{fmt(s.minutes)}</td><td data-label="Partidos">{s.n}</td></tr>)}</tbody></table></div>
 </section>;
}
