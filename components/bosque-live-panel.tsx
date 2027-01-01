'use client';
import {useEffect,useId,useState,useRef} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Radio,MessagesSquare,RefreshCw,Clock3} from 'lucide-react';
import {useLiveScores} from '../lib/use-live-scores';
import {boxFeedSchema,type BoxFeed,type BoxData} from '../lib/live-boxscore';
import {recentCourt} from '../lib/recent-court';
import {courtPlayLabel} from '../lib/court-playback';
import {playContextPath} from '../lib/play-context';
import TeamLogo from './team-logo';
import MatchPlayerPortrait from './match-player-portrait';
import AnimatedScore from './animated-score';
import {useChartSelection} from './local-continuity';
import {livePresentation} from '../lib/live-presentation';
import {LIVE_POLL_MS} from '../lib/live-refresh';

function PlayFeed({data,routeId,href}:{data:BoxData;routeId:string;href:string}){
 const [count,setCount]=useState(60),feed=useRef<HTMLDivElement>(null),[awayFromLatest,setAwayFromLatest]=useState(false),plays=[...(data.context?.plays??[])].reverse(),players=data.teams.flatMap(t=>t.players);
 return <div className="bosque-play-list" ref={feed} onScroll={event=>setAwayFromLatest(event.currentTarget.scrollTop>100)} tabIndex={0} role="region" aria-label="Jugada a jugada del partido">
  {awayFromLatest&&<button type="button" className="bosque-latest-play" onClick={()=>{feed.current?.scrollTo({top:0,behavior:'smooth'});}}>Volver a la última jugada ↑</button>}
  {plays.length?<ol>{plays.slice(0,count).map(play=>{const player=players.find(p=>p.id===play.athleteId);return <li key={play.id}><Link href={playContextPath(routeId,play.id)??href} className="bosque-play-row"><span className="bosque-play-clock">{play.period<=4?'C'+play.period:'TE'+(play.period-4)}<b>{play.clock}</b></span>{player?<MatchPlayerPortrait person={player}/>:play.team?<TeamLogo team={play.team} size={28}/>:<Clock3 size={23} aria-hidden="true"/>}<span className="bosque-play-description">{player&&<strong>{player.name}</strong>}<span>{courtPlayLabel(play)}</span><small>{play.text}</small></span><b className="bosque-play-score">{play.awayScore}–{play.homeScore}</b></Link></li>;})}</ol>:<p className="bosque-feed-empty">Todavía no hay jugadas publicadas.</p>}
  {plays.length>count&&<button className="bosque-more-plays" type="button" onClick={()=>setCount(n=>Math.min(n+60,1500))}>Mostrar jugadas anteriores</button>}
 </div>;
}

export default function BosqueLivePanel(){
 const {feed,failed,now}=useLiveScores(),[chosen,choose]=useChartSelection('background-match'),selectorId=useId();
 const [remote,setRemote]=useState<{id:string;value:BoxFeed|null;failed:boolean}|null>(null),[retry,setRetry]=useState(0);
 const age=feed?.fetchedAt?now-Date.parse(feed.fetchedAt):Infinity,fresh=!!feed&&!failed&&feed.status==='ready'&&age>=-5000&&age<90000;
 const games=feed?.games??[],picked=games.find(g=>g.id===chosen),game=picked??games.find(g=>g.state==='live')??games.find(g=>g.state==='scheduled')??games.at(-1);
 const gameId=game?.id,routeId=game?.nbaId??(gameId?'espn-'+gameId:null),state=game?.state,fetchable=state==='live'||state==='final';
 useEffect(()=>{
  if(!gameId||!routeId||!fetchable)return;
  let active=true,busy=false;const controller=new AbortController();
  const refresh=async()=>{
   if(busy||document.visibilityState==='hidden')return;busy=true;
   try{
    const response=await fetch('/api/nba/live/'+routeId,{credentials:'omit',cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
    if(!response.ok)throw Error('No disponible');const value=boxFeedSchema.parse(await response.json());if(value.data&&value.data.game.id!==gameId)throw Error('Partido incorrecto');
    if(active)setRemote({id:gameId,value,failed:value.status!=='ready'});
   }catch{if(active)setRemote(previous=>({id:gameId,value:previous?.id===gameId?previous.value:null,failed:true}));}finally{busy=false;}
  };
  void refresh();const timer=state==='live'?setInterval(()=>void refresh(),LIVE_POLL_MS):null,resume=()=>void refresh();document.addEventListener('visibilitychange',resume);
  return()=>{active=false;controller.abort();if(timer)clearInterval(timer);document.removeEventListener('visibilitychange',resume);};
 },[gameId,routeId,state,fetchable,retry]);
 const current=remote?.id===gameId?remote:null,box=current?.value,boxAge=box?.fetchedAt?now-Date.parse(box.fetchedAt):Infinity;
 const data=box?.data??null,boxFresh=!!data&&!current?.failed&&box?.status==='ready'&&(state==='final'||boxAge>=-5000&&boxAge<90000),live=state==='live'&&fresh;
 const event=data&&boxFresh?recentCourt(data.context?.plays??[],data.teams.map(t=>t.code)):null;
 const location=live?(event?.shot?(event.shot.value!==1?event.shot.play.shotLocation:null):event?.activity?.location):null,point=location?{x:3+.88*location.x,y:42-.88*location.y}:null;
 const href=routeId?'/partidos/'+routeId+'?matchTab=live':'/?view=calendar';
 const presentation=game?livePresentation(game,{fresh,failed}):null;
 return <aside className="bosque-live" aria-label="Ahora en la cancha">
  <header><Radio size={17}/><h3>Ahora en la cancha</h3>{presentation&&<span data-state={presentation.tone} role="status">{presentation.label}</span>}</header>
  <div className="bosque-game-picker"><label htmlFor={selectorId}>Partido para seguir</label><select id={selectorId} value={picked?.id??''} onChange={e=>choose(e.target.value||null)}><option value="">Automático</option>{games.map(g=><option key={g.id} value={g.id}>{g.away} – {g.home} · {g.state==='live'?'En vivo':g.state==='final'?'Final':g.state==='scheduled'?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'})+' ARG':g.detail}</option>)}</select></div>
  {game?<>
   <div className="bosque-match-overview"><div className="bosque-match-score"><div className="bosque-score"><span><TeamLogo team={game.away} size={25}/><b>{game.away}</b></span><strong><AnimatedScore value={game.awayScore} enabled={live}/><i>–</i><AnimatedScore value={game.homeScore} enabled={live}/></strong><span><TeamLogo team={game.home} size={25}/><b>{game.home}</b></span></div><p className="bosque-game-clock">{!fresh?'Último marcador disponible':state==='scheduled'?new Date(game.startsAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' ARG':game.detail}</p><p className="bosque-current-play" aria-live="polite">{event?.timeout?'Tiempo muerto':event?.action?courtPlayLabel(event.action):state==='final'?'Partido finalizado':state==='scheduled'?'Por comenzar':current?.failed?'No pudimos actualizar las jugadas':current?'Esperando la próxima jugada…':'Cargando jugadas…'}</p>{event?.shot&&!point&&live&&<small>Ubicación del tiro no disponible</small>}</div>
    <div className="bosque-court"><svg data-current-play={event?.action?.id} viewBox="0 0 50 47" role="img" aria-label={point?'Ubicación de la jugada actual':event?.timeout?'Tiempo muerto':'Cancha del partido'}><g fill="none" stroke="currentColor" strokeWidth=".3"><rect x="3" y="3" width="44" height="41"/><path d="M17 44V25H33V44M3 9H6C13 1 37 1 44 9H47"/><circle cx="25" cy="25" r="6"/><path d="M3 13Q25 -3 47 13M20 43H30"/><circle cx="25" cy="42" r="1.1"/></g>{point&&event?.shot&&<g key={event.action?.id} className={'bosque-shot '+(event?.shot?.made?'made':'missed')}><path d={'M'+point.x+' '+point.y+'Q'+point.x+' '+Math.min(point.y,22)+' '+(event?.shot?.made?25:28)+' '+(event?.shot?.made?42:40)} fill="none"/><circle className="bosque-shot-origin" cx={point.x} cy={point.y} r=".9"/>{event?.shot?.made&&<circle className="bosque-rim-pulse" cx="25" cy="42" r="1.8" fill="none"/>}</g>}{point&&event?.activity&&<g className="bosque-event-marker" data-current-event={event.activity.play.id} data-event-kind={event.activity.kind}><title>{courtPlayLabel(event.activity.play)+' · Ubicación informada'}</title><circle cx={point.x} cy={point.y} r="1.8" fill="none" stroke="currentColor" strokeWidth=".35"/><circle cx={point.x} cy={point.y} r=".9" fill="currentColor" stroke="white" strokeWidth=".25"/></g>}</svg></div>
   </div>
   <div className="bosque-feed-heading"><h4>Jugada a jugada</h4><span>{data?.context?.plays.length??0}</span>{fetchable&&<button type="button" aria-label="Actualizar jugadas" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={14}/></button>}</div>
   {current?.failed&&<div className="bosque-feed-warning" role="status">{data?'Últimas jugadas disponibles · sin actualizar':'No se pudieron cargar las jugadas.'}<button type="button" onClick={()=>setRetry(n=>n+1)}>Reintentar</button></div>}
   {data&&routeId?<PlayFeed key={gameId} data={data} routeId={routeId} href={href}/>:<div className="bosque-feed-empty">{state==='scheduled'?'Las jugadas aparecerán cuando empiece el partido.':fetchable&&!current?'Cargando jugadas…':'No hay jugadas disponibles.'}</div>}
   <footer className="bosque-live-footer"><Link className="bosque-game-link" href={href}>Ver partido<ArrowUpRight size={16}/></Link><Link className="bosque-tribuna-link" href="/comunidad"><MessagesSquare size={16}/>La tribuna<ArrowUpRight size={14}/></Link></footer>
  </>:<div className="bosque-no-game"><h4>{failed?'No pudimos consultar la jornada':'La próxima jornada empieza acá.'}</h4><Link href="/?view=calendar">Ver calendario ↗</Link></div>}
 </aside>;
}
