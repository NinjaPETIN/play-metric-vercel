'use client';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import type {CalendarGame} from '../../lib/calendar-live';
import type {CatalogStat} from '../../lib/catalog-summary';
import ui from './home-dashboard.module.css';
export function HomeUpcoming({game,team,now}:{game:CalendarGame|null;team:string;now:number}){
 const live=game?.status===2,rival=game?(game.home===team?'vs. '+game.away:'@ '+game.home):null,today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),day=game?.startsAt?new Date(game.startsAt).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}):null;
 return <div className={ui.upcomingWrap}><Link className={ui.nextGame} href={game?'/partidos/'+game.id+'?matchTab=live':'/jornada'} data-live={live||undefined}>{game?<><span>{live?'En vivo':day===today?'Hoy':new Date(game.startsAt!).toLocaleDateString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'numeric',month:'short'})} · <b>{rival}</b>{!live&&<> · {new Date(game.startsAt!).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'})} ARG</>}</span><ArrowUpRight size={13}/></>:<span>Próximo partido a confirmar</span>}</Link></div>;
}
export function HomeSample({stat,last=10}:{stat:CatalogStat;last?:number}){
 const date=(value:string)=>new Date(value+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short',timeZone:'UTC'});
 return <span className={ui.sampleCaption} data-short={stat.n<5||undefined}><b>{stat.n<5?'Muestra corta':stat.n<last?'Muestra parcial':'Muestra'} · {stat.n}/{last} PJ</b><small>{stat.period?stat.period.from===stat.period.through?date(stat.period.from):date(stat.period.from)+' – '+date(stat.period.through):'Período no disponible'}</small></span>;
}
