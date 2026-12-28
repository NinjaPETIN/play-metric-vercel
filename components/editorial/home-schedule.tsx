'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,CalendarDays,ChevronLeft,ChevronRight,RefreshCw} from 'lucide-react';
import type {CalendarGame} from '../../lib/calendar-live';
import TeamLogo from '../team-logo';
import ui from './home-dashboard.module.css';
export default function HomeSchedule({games,dayLabel,liveCount,loading,error,onRetry}:{games:CalendarGame[];dayLabel:string|null;liveCount:number;loading:boolean;error:boolean;onRetry:()=>void}){
 const scroll=useRef<HTMLDivElement>(null),[position,setPosition]=useState(0),index=Math.min(position,Math.max(0,games.length-1));
 function move(next:number){const el=scroll.current;if(el)el.scrollTo({left:el.clientWidth*next,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 return <section className={ui.schedule} aria-label="Jornada NBA"><header className={ui.scheduleHeading}><div><strong><CalendarDays size={17}/>Jornada NBA</strong><small>{dayLabel??'Horarios ARG'}</small>{liveCount>0&&<span className={ui.liveBadge}>{liveCount} en vivo</span>}</div><Link href="/jornada">Ver todos los partidos <ArrowUpRight size={15}/></Link></header>
  <div ref={scroll} className={ui.gamesStrip} style={{'--match-count':Math.max(1,games.length)} as React.CSSProperties} onScroll={e=>setPosition(Math.round(e.currentTarget.scrollLeft/Math.max(1,e.currentTarget.clientWidth)))}>{games.map(g=>{const fresh=g.live&&!g.live.stale;return <Link className={ui.stripGame} key={g.id} href={'/partidos/'+g.id+'?matchTab=live'}><span className={ui.match}><span className={ui.club}><TeamLogo team={g.away} size={30}/><b>{g.away}</b></span><span className={ui.matchCenter}>{g.status!==1?<><strong>{g.awayScore??'—'} — {g.homeScore??'—'}</strong><small data-live={fresh&&g.status===2}>{g.status===3?'Final':fresh?g.live!.detail:'En actualización'}</small></>:<><strong>{g.startsAt?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'}):'A confirmar'}</strong><small>ARG · Ver previa ↗</small></>}</span><span className={ui.club}><TeamLogo team={g.home} size={30}/><b>{g.home}</b></span></span></Link>;})}
  {!games.length&&(loading?<p className={ui.stripState} role="status">Cargando jornada…</p>:<div className={ui.stripState}>{error?<><span>No pudimos actualizar la jornada.</span><button className={ui.textButton} onClick={onRetry}><RefreshCw size={14}/>Reintentar</button></>:<span>No hay partidos disponibles.</span>}</div>)}</div>
  {games.length>1&&<nav className={ui.schedulePaging} aria-label="Recorrer partidos"><button type="button" aria-label="Partido anterior" disabled={index===0} onClick={()=>move(index-1)}><ChevronLeft size={18}/></button><span aria-live="polite">{index+1} / {games.length}</span><button type="button" aria-label="Partido siguiente" disabled={index===games.length-1} onClick={()=>move(index+1)}><ChevronRight size={18}/></button></nav>}
 </section>;
}
