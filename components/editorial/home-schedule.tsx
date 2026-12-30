'use client';
import Link from 'next/link';
import {ArrowUpRight,CalendarDays,RefreshCw} from 'lucide-react';
import type {CalendarGame} from '../../lib/calendar-live';
import TeamLogo from '../team-logo';
import ui from './home-dashboard.module.css';
export default function HomeSchedule({games,dayLabel,liveCount,loading,error,onRetry}:{games:CalendarGame[];dayLabel:string|null;liveCount:number;loading:boolean;error:boolean;onRetry:()=>void}){
 return <section className={ui.schedule} aria-label="Jornada NBA"><header className={ui.scheduleHeading}><div><strong><CalendarDays size={17}/>Jornada NBA</strong><small>{dayLabel??'Horarios ARG'}</small>{games.length>0&&<span className={ui.scheduleCount}>{games.length} {games.length===1?'partido':'partidos'}</span>}{liveCount>0&&<span className={ui.liveBadge}>{liveCount} en vivo</span>}</div><Link href="/jornada">Ver calendario <ArrowUpRight size={15}/></Link></header>
  <div className={ui.gamesStrip} style={{'--match-count':Math.max(1,Math.min(games.length>4&&games.length<=6?3:4,games.length)),'--match-count-mid':Math.max(1,Math.min(3,games.length)),'--match-count-small':Math.max(1,Math.min(2,games.length))} as React.CSSProperties}>{games.map(g=>{const fresh=g.live&&!g.live.stale;return <Link className={ui.stripGame} data-status={g.status} key={g.id} href={'/partidos/'+g.id+'?matchTab=live'}><span className={ui.match}><span className={ui.club}><TeamLogo team={g.away} size={30}/><b>{g.away}</b></span><span className={ui.matchCenter}>{g.status!==1?<><strong>{g.awayScore??'—'} — {g.homeScore??'—'}</strong><small data-live={fresh&&g.status===2}>{g.status===3?'Final':fresh?g.live!.detail:'En actualización'}</small></>:<><strong>{g.startsAt?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'}):'A confirmar'}</strong><small>ARG · Previa ↗</small></>}</span><span className={ui.club}><TeamLogo team={g.home} size={30}/><b>{g.home}</b></span></span></Link>;})}
  {!games.length&&(loading?<p className={ui.stripState} role="status">Cargando jornada…</p>:<div className={ui.stripState}>{error?<><span>No pudimos actualizar la jornada.</span><button className={ui.textButton} onClick={onRetry}><RefreshCw size={14}/>Reintentar</button></>:<span>No hay partidos disponibles.</span>}</div>)}</div>
 </section>;
}
