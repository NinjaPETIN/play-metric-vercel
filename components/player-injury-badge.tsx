'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Plus} from 'lucide-react';
import {loadCachedData} from '../lib/client-data-cache';
import {returnEstimate,type PlayerInjury} from '../lib/player-injuries';
type Feed={players:PlayerInjury[];fetchedAt:string;dataStale?:boolean};
export default function PlayerInjuryBadge({playerId,team}:{playerId:string;team?:string|null}){
 const [feed,setFeed]=useState<Feed|null>(null),[open,setOpen]=useState(false),[position,setPosition]=useState({left:0,top:0}),button=useRef<HTMLButtonElement>(null),id=useId();
 useEffect(()=>{let active=true;void loadCachedData<Feed>('/api/nba/injuries').then(d=>{if(active)setFeed(d);}).catch(()=>{});return()=>{active=false;};},[]);
 const injury=feed?.players.find(p=>p.playerId===playerId&&(!team||!p.team||p.team===team));
 function show(){const rect=button.current?.getBoundingClientRect();if(!rect)return;setPosition({left:Math.max(12,Math.min(rect.left,innerWidth-312)),top:Math.min(rect.bottom+8,Math.max(12,innerHeight-Math.min(390,innerHeight*.7)-16))});setOpen(true);}
 useEffect(()=>{if(!open)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);button.current?.focus();}};const pointer=(event:PointerEvent)=>{if(!button.current?.contains(event.target as Node)&&!(event.target as Element)?.closest?.('[data-injury-popup]'))setOpen(false);};const hide=(event:Event)=>{if(!(event.target as Element)?.closest?.('[data-injury-popup]'))setOpen(false);};document.addEventListener('keydown',close);document.addEventListener('pointerdown',pointer);window.addEventListener('scroll',hide,true);return()=>{document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',pointer);window.removeEventListener('scroll',hide,true);};},[open]);
 if(!injury)return null;
 return <span className="player-injury-badge"><button ref={button} type="button" aria-label={'Lesión de '+injury.name} aria-expanded={open} aria-describedby={open?id:undefined} onPointerEnter={e=>{if(e.pointerType==='mouse')show();}} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))show();}} onClick={()=>open?setOpen(false):show()} onPointerLeave={e=>{if(e.pointerType==='mouse'&&!(e.relatedTarget as Element)?.closest?.('[data-injury-popup]'))setOpen(false);}}><Plus size={16} strokeWidth={3}/></button>{open&&createPortal(<div id={id} data-injury-popup role="tooltip" className="injury-popup" style={position} onPointerLeave={()=>setOpen(false)}><strong>{injury.name} · {injury.status}</strong><p>{injury.reason}</p>{injury.note&&<p className="injury-source-note">{injury.note}</p>}<dl><dt>Regreso estimado</dt><dd>{returnEstimate(injury.returnDate)}</dd><dt>Inicio de la lesión</dt><dd>No publicado; la fecha del reporte no indica el inicio.</dd><dt>Último reporte</dt><dd>{new Date(injury.reportedAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})} ARG</dd></dl>{feed?.dataStale&&<small>Última información disponible; pendiente de actualización.</small>}<small>Fuente: ESPN · Estimación, sujeta a cambios.</small></div>,document.body)}</span>;
}
