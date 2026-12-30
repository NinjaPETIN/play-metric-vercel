'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react';
import {loadCachedData} from '../lib/client-data-cache';
import {calendarGameDay} from '../lib/calendar-experience';
import type {Calendar} from '../lib/nba-snapshot';
import type {ScheduledGame} from './calendar-panel';

export default function MatchDayNavigation({match}:{match:ScheduledGame}){
 const [calendar,setCalendar]=useState<Calendar|null>(null),router=useRouter();
 useEffect(()=>{let active=true;loadCachedData<Calendar>('/api/nba/calendar').then(data=>{if(active)setCalendar(data);}).catch(()=>{});return()=>{active=false;};},[]);
 const day=calendarGameDay(match),games=(calendar?.games??[match]).filter(g=>calendarGameDay(g)===day&&g.competition===match.competition).sort((a,b)=>(a.startsAt??a.date).localeCompare(b.startsAt??b.date)||a.id.localeCompare(b.id)),index=games.findIndex(g=>g.id===match.id),previous=games[index-1],next=games[index+1];
 const path=(id:string)=>'/partidos/'+id+'?matchTab=live';
 return <nav className="match-day-navigation" aria-label="Navegar partidos de la jornada"><Link href="/jornada" aria-label="Volver a la Jornada NBA"><CalendarDays size={18}/><span>Jornada</span></Link>{previous&&<Link href={path(previous.id)} aria-label={'Partido anterior: '+previous.away+' contra '+previous.home}><ChevronLeft size={19}/></Link>}<label><span>{new Date(day+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'long',timeZone:'UTC'})} · {games.length} {games.length===1?'partido':'partidos'}</span><select aria-label="Elegir otro partido de la jornada" value={match.id} onChange={e=>router.push(path(e.target.value))}>{games.map(g=><option key={g.id} value={g.id}>{g.away} vs. {g.home}{g.status===3?' · Final':g.startsAt?' · '+new Date(g.startsAt).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Argentina/Buenos_Aires'}):''}</option>)}</select></label>{next&&<Link href={path(next.id)} aria-label={'Partido siguiente: '+next.away+' contra '+next.home}><ChevronRight size={19}/></Link>}</nav>;
}
