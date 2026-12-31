'use client';
import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Plus} from 'lucide-react';
import {loadCachedData} from '../lib/client-data-cache';
import {returnEstimate,type PlayerInjury} from '../lib/player-injuries';
type Feed={players:PlayerInjury[];fetchedAt:string;dataStale?:boolean};
export default function PlayerInjuryBadge({playerId,team}:{playerId:string;team?:string|null}){
 const [feed,setFeed]=useState<Feed|null>(null),[open,setOpen]=useState(false),[portal,setPortal]=useState<HTMLElement|null>(null),[position,setPosition]=useState({left:0,top:0});
 const button=useRef<HTMLButtonElement>(null),popup=useRef<HTMLDivElement>(null),pinned=useRef(false),id=useId();
 const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{let active=true;void loadCachedData<Feed>('/api/nba/injuries').then(d=>{if(active)setFeed(d);}).catch(()=>{});return()=>{active=false;};},[]);
 const injury=feed?.players.find(p=>p.playerId===playerId&&(!team||!p.team||p.team===team));
 function cancelClose(){if(closeTimer.current!==null){clearTimeout(closeTimer.current);closeTimer.current=null;}}
 function close(){cancelClose();pinned.current=false;setOpen(false);}
 function show(){cancelClose();setPortal(button.current?.closest('dialog')??document.body);setOpen(true);}
 function leave(){cancelClose();if(!pinned.current)closeTimer.current=setTimeout(()=>{setOpen(false);closeTimer.current=null;},180);}
 useEffect(()=>()=>{if(closeTimer.current!==null)clearTimeout(closeTimer.current);},[]);
 useLayoutEffect(()=>{
  if(!open)return;
  const anchor=button.current?.getBoundingClientRect(),panel=popup.current?.getBoundingClientRect();
  if(!anchor||!panel)return;
  const left=Math.max(12,Math.min(anchor.left,innerWidth-panel.width-12));
  const below=anchor.bottom+8,above=anchor.top-panel.height-8;
  const top=below+panel.height<=innerHeight-12?below:above>=12?above:Math.max(12,innerHeight-panel.height-12);
  setPosition({left,top});
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){pinned.current=false;setOpen(false);}};
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!button.current?.contains(event.target)&&!popup.current?.contains(event.target)){pinned.current=false;setOpen(false);}};
  const scroll=(event:Event)=>{if(!(event.target instanceof Node&&popup.current?.contains(event.target))){pinned.current=false;setOpen(false);}};
  const resize=()=>{pinned.current=false;setOpen(false);};
  document.addEventListener('keydown',escape);document.addEventListener('pointerdown',outside);window.addEventListener('scroll',scroll,true);window.addEventListener('resize',resize);
  return()=>{document.removeEventListener('keydown',escape);document.removeEventListener('pointerdown',outside);window.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',resize);};
 },[open]);
 if(!injury)return null;
 return <span className="player-injury-badge"><button ref={button} type="button" aria-label={'Lesión de '+injury.name} aria-expanded={open} aria-controls={open?id:undefined} aria-describedby={open?id:undefined}
  onPointerEnter={event=>{if(event.pointerType==='mouse')show();}} onPointerLeave={event=>{if(event.pointerType==='mouse')leave();}}
  onFocus={event=>{if(event.currentTarget.matches(':focus-visible'))show();}} onBlur={close}
  onKeyDown={event=>{if(!open||!popup.current)return;const direction={ArrowDown:40,ArrowUp:-40,PageDown:popup.current.clientHeight,PageUp:-popup.current.clientHeight}[event.key as 'ArrowDown'|'ArrowUp'|'PageDown'|'PageUp'];if(direction){event.preventDefault();popup.current.scrollBy({top:direction});}}}
  onClick={()=>{if(pinned.current&&open)close();else{pinned.current=true;show();}}}><Plus size={20} strokeWidth={3.5} aria-hidden="true"/></button>
  {open&&createPortal(<div ref={popup} id={id} data-injury-popup role="tooltip" className="injury-popup" style={position} onPointerEnter={cancelClose} onPointerLeave={leave}>
   <strong>{injury.name}<span className="injury-status">{injury.status}</span></strong><p className="injury-reason">{injury.reason}</p>
   {injury.note&&<p className="injury-source-note">{injury.note}</p>}
   <dl><dt>Regreso estimado</dt><dd>{returnEstimate(injury.returnDate)}</dd><dt>Inicio de la lesión</dt><dd>No publicado; la fecha del reporte no indica el inicio.</dd><dt>Último reporte</dt><dd>{new Date(injury.reportedAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})} ARG</dd></dl>
   {feed?.dataStale&&<small>Última información disponible; pendiente de actualización.</small>}<small>Fuente: ESPN · Estimación, sujeta a cambios.</small>
  </div>,portal??document.body)}</span>;
}
