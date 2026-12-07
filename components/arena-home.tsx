'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {CalendarDays,ChevronRight} from 'lucide-react';
import {calendarSchema,type Calendar} from '../lib/nba-snapshot';
import {arenaSchedule} from '../lib/arena-schedule';
import {loadCachedData} from '../lib/client-data-cache';
import TeamLogo from './team-logo';
import LiveScoreStrip from './live-score-strip';

export default function ArenaHome({guest=false,hideSchedule=false,scheduleOnly=false}:{guest?:boolean;hideSchedule?:boolean;scheduleOnly?:boolean}){
 const [calendar,setCalendar]=useState<Calendar|null>(null),[now,setNow]=useState<string|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{
  if(hideSchedule)return;
  const update=()=>setNow(new Date().toISOString());
  const initial=setTimeout(update,0),timer=setInterval(update,60000);
  let active=true;
  loadCachedData<unknown>('/api/nba/calendar').then(raw=>{if(active)setCalendar(calendarSchema.parse(raw));}).catch(()=>{if(active)setFailed(true);});
  return()=>{active=false;clearTimeout(initial);clearInterval(timer);};
 },[hideSchedule]);
 const selection=calendar&&now?arenaSchedule(calendar,now):null;
 const day=selection?.day?new Date(selection.day+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short'}):null;
 return <div className="arena-opening">
  {!hideSchedule&&<LiveScoreStrip><section className="arena-schedule" aria-label="Partidos NBA del calendario">
   <div className="arena-schedule-label"><CalendarDays size={17}/><strong>{selection?.today?'Partidos del día':'Próxima jornada'}</strong><small>{day??'Calendario NBA'}</small></div>
   <div className="arena-match-strip" tabIndex={0} aria-label="Deslizar para ver partidos">
    {!selection&&!failed&&<p role="status">Consultando calendario…</p>}
    {failed&&<p>No pudimos consultar el calendario. Podés reintentarlo en Partidos.</p>}
    {selection&&!selection.games.length&&<p>No hay próximos partidos en el calendario disponible.</p>}
    {selection?.games.map(g=><Link className="arena-match" key={g.id} href={'/partidos/'+g.id} aria-label={`${g.awayName} contra ${g.homeName}, ${day}`}>
     <span><TeamLogo team={g.away} size={28}/><b>{g.away}</b></span>
     <span className="arena-match-state"><strong>{g.status===3&&g.awayScore!==null&&g.homeScore!==null?`${g.awayScore} – ${g.homeScore}`:g.startsAt?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'}):'A confirmar'}</strong><small>{g.status===3?'Final':g.status===2?'En juego*':'ARG'}</small></span>
     <span><TeamLogo team={g.home} size={28}/><b>{g.home}</b></span>
    </Link>)}
   </div>
   <Link className="arena-calendar-link" href="/?view=calendar">Ver calendario<ChevronRight size={15}/></Link>
  </section>
  </LiveScoreStrip>}
  {!scheduleOnly&&<section className="edition-opening" aria-labelledby="arena-title"><div className="edition-masthead"><span>STATLANE · TU PROPIA LECTURA</span><span>Estadísticas / Contexto / Comunidad</span></div><h1 id="arena-title">Cada número cuenta <em>una historia.</em></h1><div className="edition-spread"><div data-seasonal-frost className="edition-cover"><span aria-hidden="true">NBA</span><Image src="https://cdn.nba.com/headshots/nba/latest/1040x760/1628983.png" width={1040} height={760} sizes="(max-width:760px) 100vw, 60vw" loading="eager" alt="Shai Gilgeous-Alexander"/><div><h2>El pulso de la jornada.</h2><Link className="button" href="/?view=calendar">Entrar a la jornada</Link></div></div><div className="edition-stories"><article><small>ENCONTRÁ TU PRÓXIMA PREGUNTA</small><h2>Un promedio.<br/>Muchas noches.</h2><p>Compará el rendimiento habitual con los partidos excepcionales. La muestra y la línea siempre a la vista.</p><Link href="/?view=markets">Abrir el laboratorio</Link></article><article><small>OTRA MIRADA SUMA</small><h2>El análisis también se comparte.</h2><p>Tu seguimiento y la comunidad, conectados con lo que pasa en la cancha.</p><Link href={guest?'/login?return_to=%2Fcomunidad':'/comunidad'}>{guest?'Sumarte a la comunidad':'Entrar a la comunidad'}</Link></article></div></div></section>}
 </div>;
}

