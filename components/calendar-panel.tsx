'use client';
import {useEffect,useMemo,useState} from 'react';
import dynamic from 'next/dynamic';
import MatchConversation from './match-conversation';
import {CalendarDays,ChevronLeft,ChevronRight,RefreshCw,Star} from 'lucide-react';
import {loadCachedData} from '../lib/client-data-cache';
import {useLiveScores} from '../lib/use-live-scores';
import {calendarWithLive,type CalendarGame} from '../lib/calendar-live';
import {matchContext} from '../lib/calendar-context';
import {boxFeedSchema,type BoxFeed} from '../lib/live-boxscore';
import {competitions,type Competition} from '../lib/competitions';
import type {Calendar} from '../lib/nba-snapshot';
import TeamLogo from './team-logo';
import {GameReferenceHistory} from './game-references';
import DailyTrendsPanel from './daily-trends-panel';
import Portrait from './match-player-portrait';
import {useWatchlist,FollowButton} from './watchlist-provider';
import {teamNames} from '../lib/team-overview';
import {scoreboardPriority} from '../lib/scoreboard-order';
const LiveStage=dynamic(()=>import('./live-boxscore'),{loading:()=> <div className="stage-loading" role="status">Preparando el seguimiento del partido…</div>});
export type ScheduledGame=Calendar['games'][number];
const zone='America/Argentina/Buenos_Aires';
const localDay=(s:string)=>new Date(s).toLocaleDateString('en-CA',{timeZone:zone});
const gameDay=(g:ScheduledGame)=>localDay(g.startsAt??g.date+'T12:00:00Z');
export default function CalendarPanel({reload,workspace=false}:{reload:number;workspace?:boolean}){
 const [now,setNow]=useState(()=>Date.now()),live=useLiveScores(),clock=Math.max(now,live.now);
 const [data,setData]=useState<Calendar|null>(null),[mode,setMode]=useState('today'),[competition,setCompetition]=useState<Competition|'all'>('all'),[query,setQuery]=useState(''),[retry,setRetry]=useState(0),[offset,setOffset]=useState(0);
 const {watch,authenticated,toggle:toggleWatch}=useWatchlist();
 const [localFavorites,setFavorites]=useState<string[]>([]),[ready,setReady]=useState(false),[selected,setSelected]=useState<string|null>(null);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const requestKey=reload+':'+retry;
 const [result,setResult]=useState<{key:string;error:string}|null>(null);
 const loading=result?.key!==requestKey,error=loading?'':result.error;
 useEffect(()=>{let active=true;loadCachedData<Calendar>('/api/nba/calendar',requestKey!=='0:0').then(calendar=>{if(active){setData(calendar);setResult({key:requestKey,error:''});}}).catch((error:Error)=>{if(active)setResult({key:requestKey,error:error.message});});return()=>{active=false;};},[requestKey]);
 useEffect(()=>{const timer=setTimeout(()=>{try{const raw=sessionStorage.getItem('playmetric:calendar:v1');if(raw){const r=JSON.parse(raw);if(['week','today','finished','live','favorites'].includes(r.mode))setMode(r.mode);if(['all','regular','preseason','playoffs'].includes(r.competition))setCompetition(r.competition);if(typeof r.query==='string')setQuery(r.query.slice(0,200));if(Number.isInteger(r.offset)&&Math.abs(r.offset)<=365)setOffset(r.offset);if(typeof r.selected==='string'&&/^(?:\d{10}|espn-\d{1,12})$/.test(r.selected))setSelected(r.selected);}const saved=JSON.parse(localStorage.getItem('statlane:favorite-teams:v1')??'[]');if(Array.isArray(saved))setFavorites(saved.filter((v:unknown)=>typeof v==='string'&&/^[A-Z]{2,4}$/.test(v)).slice(0,30));}catch{}setReady(true);},0);return()=>clearTimeout(timer);},[]);
 useEffect(()=>{if(ready)try{sessionStorage.setItem('playmetric:calendar:v1',JSON.stringify({mode,competition,query,offset,selected}));localStorage.setItem('statlane:favorite-teams:v1',JSON.stringify(localFavorites));}catch{}},[ready,mode,competition,query,offset,selected,localFavorites]);
 const favorites=authenticated?watch.teams:localFavorites;
 const updated=useMemo(()=>calendarWithLive(data,live.feed,clock,live.failed),[data,live.feed,clock,live.failed]);
 const day=localDay(new Date(clock+offset*86400000).toISOString());
 const games=useMemo(()=>updated.filter(g=>{
  if(competition!=='all'&&g.competition!==competition)return false;
  if(!(g.home+' '+g.away+' '+g.homeName+' '+g.awayName).toLowerCase().includes(query.toLowerCase()))return false;
  const time=Date.parse(g.startsAt??g.date+'T23:59:59Z');
  if(mode==='live')return !!g.live&&g.live.state==='live'&&!g.live.stale;
  if(mode==='favorites')return (favorites.includes(g.home)||favorites.includes(g.away))&&time>=clock-86400000&&time<=clock+7*86400000;
  if(mode==='finished')return g.status===3&&time>=clock-7*86400000&&time<=clock;
  return mode==='today'?gameDay(g)===day:g.status!==3&&time>=clock-3*3600000&&time<=clock+7*86400000;
 }).sort((a,b)=>{const favored=(g:ScheduledGame)=>Number(favorites.includes(g.home)||favorites.includes(g.away));return (mode==='finished'?0:scoreboardPriority(a.live?.state??a.status)-scoreboardPriority(b.live?.state??b.status))||favored(b)-favored(a)||(mode==='finished'?(b.startsAt??b.date).localeCompare(a.startsAt??a.date):(a.startsAt??a.date).localeCompare(b.startsAt??b.date));}),[updated,mode,competition,query,clock,day,favorites]);
 const match=games.find(g=>g.id===selected)??games[0],liveCount=updated.filter(g=>g.live?.state==='live'&&!g.live.stale).length;
 const toggle=(team:string)=>{if(authenticated){void toggleWatch('teams',team);return;}setFavorites(prev=>prev.includes(team)?prev.filter(t=>t!==team):[...prev,team]);};
 const grouped=Object.groupBy(games,g=>workspace?(g.live?.state==='live'&&!g.live.stale?'En vivo':g.status===3?'Finalizados':g.status===2?'Marcadores disponibles':'Próximos'):gameDay(g));
 const tools=<div className="calendar-tools-grid"><DailyTrendsPanel day={day}/>
  {authenticated&&<GameReferenceHistory/>}
  {authenticated&&<details className="card sl-calendar-teams"><summary>Elegir mis equipos <span>{watch.teams.length}</span></summary><div>{Object.entries(teamNames).map(([team,name])=><div key={team}><TeamLogo team={team} size={28}/><span>{name}</span><FollowButton kind="teams" item={team} name={name}/></div>)}</div></details>}</div>;
 return <section className="calendar-panel statlane-calendar section-surface" data-section-design="calendar">
  {!workspace&&tools}
    <div className="calendar-controls"><div className="segmented">{[['today','Hoy'],['live','En vivo · '+liveCount],['week','Próximos'],['finished','Resultados'],['favorites','Mis equipos']].map(([k,v])=><button key={k} aria-pressed={mode===k} className={mode===k?'selected':''} onClick={()=>{setMode(k);setSelected(null);setOffset(0);}}>{k==='live'&&<i className="calendar-live-dot"/>}{v}</button>)}</div>
  <div className="calendar-date"><button className="icon" aria-label="Día anterior" onClick={()=>{setMode('today');setOffset(n=>n-1);setSelected(null);}}><ChevronLeft size={18}/></button><span><CalendarDays size={16}/>{new Date(day+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short'})}</span><button className="icon" aria-label="Día siguiente" onClick={()=>{setMode('today');setOffset(n=>n+1);setSelected(null);}}><ChevronRight size={18}/></button></div>
  <select aria-label="Competición del calendario" value={competition} onChange={e=>setCompetition(e.target.value as Competition|'all')}><option value="all">NBA · Todas</option>{Object.entries(competitions).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select><input aria-label="Buscar equipo en calendario" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar equipo"/><button className="icon" aria-label="Recargar calendario" disabled={loading} onClick={()=>setRetry(n=>n+1)}><RefreshCw size={16} className={loading?'spinning':undefined}/></button></div>
  {error&&<div className="error-banner" role="alert">No pudimos actualizar los partidos.<button className="button subtle" onClick={()=>setRetry(n=>n+1)}>Reintentar</button></div>}
  <div className="calendar-board jornada-board" aria-busy={loading}><div>{loading&&!data?<div className="empty">Cargando partidos…</div>:games.length?Object.entries(grouped).map(([date,list])=><div className="calendar-day" key={date}><h2><CalendarDays size={16}/>{workspace?date:new Date(date+'T12:00:00Z').toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'})}</h2><div className="calendar-games">{list?.map(g=><MatchCard key={g.id} game={g} selected={match?.id===g.id} favorites={favorites} onFavorite={toggle} onSelect={()=>{setSelected(g.id);if(window.matchMedia('(max-width: 900px)').matches)requestAnimationFrame(()=>document.getElementById('calendar-match-stage')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}));}}/>)}</div></div>):<div className="empty"><CalendarDays size={28}/><h2>{mode==='favorites'&&!favorites.length?'Elegí tus equipos':'Sin partidos en esta selección'}</h2><p>{mode==='favorites'&&!favorites.length?'Marcá la estrella junto a un equipo para priorizar sus partidos en este navegador.':'Probá otro día, período o competición.'}</p></div>}</div>
  {match&&data&&<JornadaStage key={match.id} match={match} calendar={data} now={clock} compact={workspace}/>}{!workspace&&<MatchConversation/>}</div>
  {workspace&&tools}
 </section>;
}
function JornadaStage({match,calendar,now,compact=false}:{match:CalendarGame;calendar:Calendar;now:number;compact?:boolean}){
 const [panel,setPanel]=useState<'auto'|'context'|'follow'>(compact?'context':'auto'),[contextOpen,setContextOpen]=useState(false);
 const following=panel==='follow'||panel==='auto'&&match.status!==1;
 const state=match.live?.stale?'Último marcador':match.live?.detail??(match.status===3?'Final':match.status===2?'En juego':match.startsAt?new Date(match.startsAt).toLocaleTimeString('es-AR',{timeZone:zone,hour:'2-digit',minute:'2-digit'})+' ARG':'Horario a confirmar');
 return <section className="jornada-stage" id="calendar-match-stage" aria-label="Centro del partido seleccionado"><header className="jornada-score"><div><TeamLogo team={match.away} size={48}/><strong>{match.away}</strong><b>{match.status===1?'—':match.awayScore??'—'}</b></div><span><small>{competitions[match.competition].label}</small><strong>{state}</strong></span><div><b>{match.status===1?'—':match.homeScore??'—'}</b><strong>{match.home}</strong><TeamLogo team={match.home} size={48}/></div></header>{compact?<nav className="jornada-stage-tabs" aria-label="Vista del partido seleccionado"><button type="button" aria-pressed="true">{match.status===3?'Resumen':'Previa'}</button><a href={'/partidos/'+match.id+'?matchTab=live'}>Abrir partido completo</a></nav>:<nav className="jornada-stage-tabs" aria-label="Vista del partido seleccionado"><button type="button" aria-pressed={following} onClick={()=>setPanel('follow')}>Seguimiento</button><button type="button" aria-pressed={!following} onClick={()=>setPanel('context')}>Contexto</button><a href={'/partidos/'+match.id+'?matchTab=live'}>Abrir partido completo</a></nav>}{following?<><LiveStage match={match}/><details className="jornada-context-disclosure" open={contextOpen} onToggle={e=>setContextOpen(e.currentTarget.open)}><summary>Contexto y últimos cruces</summary>{contextOpen&&<MatchInsight match={match} calendar={calendar} now={now}/>}</details></>:<MatchInsight match={match} calendar={calendar} now={now}/>}</section>;
}
function MatchCard({game:g,selected,favorites,onFavorite,onSelect}:{game:CalendarGame;selected:boolean;favorites:string[];onFavorite:(team:string)=>void;onSelect:()=>void}){
 const verified=g.live&&(g.live.state==='live'||g.live.state==='final'),href='/partidos/'+g.id+(verified?'?matchTab=live':'');
 const status=g.live?.state==='scheduled'&&g.startsAt?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:zone,hour:'2-digit',minute:'2-digit'})+' ARG':g.live?g.live.detail:g.status===3?'Final':g.status===2?'En juego':g.startsAt?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:zone,hour:'2-digit',minute:'2-digit'}):'Horario a confirmar';
 return <article className={'schedule-card calendar-match-card'+(selected?' is-selected':'')} data-game-state={g.live?.state??(g.status===3?'final':g.status===2?'live':'scheduled')}><div className="schedule-top"><b className={g.live?.state==='live'&&!g.live.stale?'positive':''}>{status}</b><span>{competitions[g.competition].label}</span></div><a className="calendar-match-score" href={href} aria-label={g.awayName+' contra '+g.homeName+', '+status}>{[{team:g.away,name:g.awayName,score:g.awayScore},{team:g.home,name:g.homeName,score:g.homeScore}].map(side=><span className="calendar-team-row" key={side.team}><TeamLogo team={side.team} size={32}/><b>{side.name}</b><small>{side.team}</small><strong>{g.status===1?'—':side.score??'—'}</strong></span>)}</a>
 <div className="calendar-team-stars">{[g.away,g.home].map(team=><button key={team} aria-pressed={favorites.includes(team)} aria-label={(favorites.includes(team)?'Quitar ':'Agregar ')+team+(favorites.includes(team)?' de':' a')+' mis equipos'} onClick={()=>onFavorite(team)}><Star size={16} fill={favorites.includes(team)?'currentColor':'none'}/>{team}</button>)}</div>
 <div className="calendar-card-actions"><a className="button" href={href}>{g.status===1?'Ver previa':g.status===3?'Ver resumen':'Seguir en vivo'}</a><button className="button subtle" onClick={onSelect} aria-pressed={selected} aria-controls="calendar-match-stage">Vista rápida<ChevronRight size={15}/></button></div></article>;
}
function MatchInsight({match,calendar,now}:{match:CalendarGame;calendar:Calendar;now:number}){
 const [feed,setFeed]=useState<BoxFeed|null>(null),[state,setState]=useState('loading');
 const liveState=match.live?.state;
 useEffect(()=>{if(!liveState||!['live','final'].includes(liveState))return;const controller=new AbortController();let busy=false;const load=async()=>{if(busy||document.visibilityState==='hidden')return;busy=true;try{const r=await fetch('/api/nba/live/'+match.id,{cache:'no-store',credentials:'omit',signal:controller.signal});if(!r.ok)throw Error();const f=boxFeedSchema.parse(await r.json());if(!controller.signal.aborted){setFeed(f);setState(f.data?'ready':'unavailable');}}catch{if(!controller.signal.aborted)setState('unavailable');}finally{busy=false;}};void load();const timer=setInterval(()=>void load(),5000);return()=>{controller.abort();clearInterval(timer);};},[match.id,liveState]);
 const context=matchContext(calendar.games,match),age=feed?.fetchedAt?now-Date.parse(feed.fetchedAt):Infinity;
 const box=age>=-5000&&age<300000&&feed?.data?.game.nbaId===match.id?feed.data:null;
 const count=Math.max(0,...(box?.context?.periods.map(p=>p.scores.length)??[]));
 return <aside id="calendar-match-insight" className="calendar-insight" aria-label="Contexto del partido seleccionado"><h2>{match.status===1?'Previa del encuentro':match.status===3?'Resumen del encuentro':'El partido, en contexto'}</h2><p>{match.awayName} vs. {match.homeName}</p><div className="calendar-insight-teams"><TeamLogo team={match.away} size={64}/><b>{match.status===1?'VS':(match.awayScore??'—')+' – '+(match.homeScore??'—')}</b><TeamLogo team={match.home} size={64}/></div>
 {box?<><h3>Marcador por cuartos</h3>{count?<div className="table-scroll"><table><thead><tr><th>Equipo</th>{Array.from({length:count},(_,i)=><th key={i}>{i<4?'C'+(i+1):'TE'+(i-3)}</th>)}<th>T</th></tr></thead><tbody>{box.teams.map(t=><tr key={t.code}><th>{t.code}</th>{Array.from({length:count},(_,i)=><td key={i}>{box.context?.periods.find(p=>p.team===t.code)?.scores[i]??'—'}</td>)}<td><b>{t.score}</b></td></tr>)}</tbody></table></div>:<p>Parciales no disponibles.</p>}<h3>Jugadores destacados</h3>{box.teams.map(t=>{const p=t.players.filter(p=>!p.didNotPlay).sort((a,b)=>(b.points??0)-(a.points??0))[0];return p?<div className="calendar-insight-leader" key={t.code}><Portrait person={p}/><span><b>{p.name}</b><small>{p.points} PTS · {p.rebounds} REB · {p.assists} AST</small></span></div>:null;})}<a className="button" href={'/partidos/'+match.id+'?matchTab=live'}>Ver estadísticas completas</a></>:match.status!==1?<p role="status">{state==='loading'&&match.live?'Consultando parciales y líderes…':'Parciales y líderes no disponibles para este encuentro. Consultá el resumen histórico.'}</p>:null}
 <h3>Últimos 5 partidos</h3><div className="calendar-form">{context.teams.map(t=><div key={t.team}><b>{t.team}</b><span>{t.form.length?t.form.map((r,i)=><i key={i} className={r==='V'?'win':'loss'}>{r}</i>):'Sin registros'}</span></div>)}</div><h3>Descanso previo</h3><div className="calendar-rest">{context.teams.map(t=><span key={t.team}><b>{t.team}</b>{t.restDays===null?'Sin registros':t.restDays+' '+(t.restDays===1?'día':'días')}</span>)}</div><h3>Últimos cruces de esta competición</h3><p>{context.meetings?match.away+' '+context.awayWins+' — '+context.homeWins+' '+match.home+' · '+context.meetings+' partidos':'Sin cruces registrados.'}</p>{match.status===1&&<p className="calendar-availability">Titulares y bajas: sin confirmar.</p>}</aside>;
}

