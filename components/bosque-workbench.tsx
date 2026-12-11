'use client';
import {useId,useState,type ReactNode} from 'react';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import type {Player} from '../lib/data';
import {markets,type Market} from '../lib/analytics';
import type {CatalogOptions,CatalogStat} from '../lib/catalog-summary';
import type {Competition} from '../lib/competitions';
import {trendGeometry} from '../lib/trend-geometry';
import CatalogTrend from './catalog-trend';
import CatalogTablePortrait from './catalog-table-portrait';
import PlayerInjuryBadge from './player-injury-badge';
import TeamLogo from './team-logo';
import {useReadingPreferences} from './reading-preferences';
import BosqueLivePanel from './bosque-live-panel';
const number=(v:number|null|undefined)=>v==null?'—':v.toLocaleString('es-AR',{maximumFractionDigits:1});
export default function BosqueWorkbench({rows,options,competition,season,onOpen,favorite}:{rows:{p:Player;m:Market;a?:CatalogStat}[];options:CatalogOptions;competition:Competition;season?:number;onOpen:(p:Player,m:Market)=>void;favorite:(p:Player,m:Market)=>ReactNode}){
 const {reduced}=useReadingPreferences(),id=useId(),[chosen,setChosen]=useState('');
 const candidates=rows.filter((r,i)=>rows.findIndex(x=>x.p.id===r.p.id)===i).slice(0,3),selected=candidates.find(r=>r.p.id===chosen)??candidates[0];
 if(!selected)return null;
 const {p,m,a}=selected,geometry=trendGeometry(a?.recent??[]),selectedOptions={...options,market:m};
 return <section className="bosque-workbench" aria-label="Mesa de análisis"><div className="bosque-research"><header className="bosque-desk-heading"><span className="eyebrow">TU MESA DE ANÁLISIS</span><h1>Leé el juego.</h1><span>{season?`${season}/${String(season+1).slice(-2)}`:''} · {options.last?'Últimos '+options.last:'Temporada'}</span></header><div className="bosque-player-tabs" role="tablist" aria-label="Jugadores de la mesa">{candidates.map((row,i)=><button role="tab" type="button" id={id+'-tab-'+i} aria-controls={id+'-panel'} aria-selected={row.p.id===p.id} tabIndex={row.p.id===p.id?0:-1} key={row.p.id} onClick={()=>setChosen(row.p.id)} onKeyDown={e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%candidates.length;else if(e.key==='ArrowLeft')n=(i+candidates.length-1)%candidates.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=candidates.length-1;else return;e.preventDefault();setChosen(candidates[n].p.id);e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[n]?.focus();}}><CatalogTablePortrait id={row.p.id} name={row.p.name}/><span>{row.p.name}</span></button>)}</div><article id={id+'-panel'} role="tabpanel" aria-labelledby={id+'-tab-'+candidates.indexOf(selected)} className="bosque-analysis-sheet"><header><div><div className="bosque-name"><button type="button" onClick={()=>onOpen(p,m)}>{p.name}</button><PlayerInjuryBadge playerId={p.id} team={p.currentTeam??p.team}/></div><span className="bosque-player-meta"><TeamLogo team={p.currentTeam??p.team} size={20}/>{p.currentTeam??p.team} · {markets[m]} · {a?.n??0} PJ</span></div><div className="bosque-primary-numbers"><div><strong>{number(a?.average)}</strong><small>PROMEDIO</small></div>{!reduced&&<div><strong>{a?.rate==null?'—':Math.round(a.rate*100)+'%'}</strong><small>{a?.hits??'—'} DE {a?.n??0}</small></div>}</div>{favorite(p,m)}</header><p className="bosque-chart-caption">{a?.recent?.length??0} partidos · Más antiguos → recientes</p><CatalogTrend key={[p.id,m,options.last,options.venue,options.opponent,options.side,options.minutes,season,competition].join(':')} a={a} label={markets[m]} side={options.side} player={p} options={selectedOptions} competition={competition} season={season} variant="line"/><div className="bosque-analysis-facts"><div><small>Mitad central del gráfico</small><strong>{number(geometry.low)} – {number(geometry.high)}</strong></div><div><small>Minutos por partido</small><strong>{number(a?.minutesAverage)}</strong></div><div><small>Muestra</small><strong>{a?.n??0} partidos</strong></div></div><footer>{!reduced&&<span>{options.side==='under'?'Menos de':'Más de'} {number(a?.line)} · {markets[m]}</span>}<button className="button subtle" type="button" onClick={()=>onOpen(p,m)}>Contexto y compañero <ArrowUpRight size={15}/></button></footer></article></div><BosqueLivePanel/><div className="bosque-desk-footer"><span>La jornada, con otra lectura.</span><Link href="/comunidad">Entrar a la tribuna ↗</Link></div></section>;
}
