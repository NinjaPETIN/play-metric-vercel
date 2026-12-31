'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Flag,ArrowRightLeft,CircleX,Pause,RotateCcw} from 'lucide-react';
import {boxFeedSchema,type BoxFeed,type BoxData} from '../lib/live-boxscore';
import type {ScheduledGame} from './calendar-panel';
import Portrait from './match-player-portrait';
import TeamLogo from './team-logo';
import {LIVE_POLL_MS} from '../lib/live-refresh';
import {courtKnown,playerGroups} from '../lib/boxscore-display';
import {matchPeriodCount,periodLabel,periodStats} from '../lib/match-period-stats';
import MatchLeaders from './match-leaders';
import ShareMatchResult from './share-match-result';
import MatchPlayerAlerts from './match-player-alerts';
import {playerShots} from '../lib/match-player-shots';
import MatchPreview from './match-preview';
import {recentCourt} from '../lib/recent-court';
import MatchCourtCenter from './match-court-center';
import MatchOnCourt from './match-on-court';
import {teamMetric,teamShooting} from '../lib/match-team-metrics';
import CourtPlayback from './court-playback';
import {playbackFrame,courtShot,type CourtSelection,type CourtPlay} from '../lib/court-playback';
import ScoreEvolution from './score-evolution';
import LiveFollowing from './live-following';
import ExplorerLineTracker from './explorer-line-tracker';
import SharePerformance from './share-performance';
import {FollowButton} from './watchlist-provider';
import MatchPlayerSheet from './match-player-sheet';
import {livePlayerKey,nbaPlayerId} from '../lib/player-identity';
import {teamColors} from '../lib/team-colors';
import type {CSSProperties} from 'react';
type Person=BoxData['teams'][number]['players'][number];
const fields=['points','rebounds','assists','fieldGoals','threes','freeThrows','fouls','minutes','steals','blocks','turnovers','plusMinus'] as const;
const headings=['PTS','REB','AST','TC','3P','TL','FAL','MIN','ROB','BLQ','PÉR','+/−'];
const compactFields=['points','rebounds','assists','minutes','fouls'] as const;
type StatField=typeof fields[number];
export default function LiveBoxscore({match,initialFeed=null,onHistorical,onPlayers,onCompare,identities=[],historicalFallback}:{historicalFallback?:ReactNode;identities?:Array<{id:string;name:string}>;match:ScheduledGame;initialFeed?:BoxFeed|null;onHistorical?:()=>void;onPlayers?:()=>void;onCompare?:(id:string)=>void}){
 const [retry,setRetry]=useState(0);
 const [contextOpen,setContextOpen]=useState(false);
 const [selectedPlayer,setSelectedPlayer]=useState<string|null>(null);
 const [focusedPlay,setFocusedPlay]=useState<string|null>(null);
 const [period,setPeriod]=useState<number|null>(null);
 const [expanded,setExpanded]=useState(true);
 const [liveStarted,setLiveStarted]=useState(()=>!!initialFeed?.data&&initialFeed.data.game.nbaId===match.id&&['live','final'].includes(initialFeed.data.game.state));
 const [section,setSection]=useState<'summary'|'stats'|'plays'|'preview'|'following'>('summary');
 useEffect(()=>{const query=new URLSearchParams(window.location.search),requested=query.get('liveSection');const timer=setTimeout(()=>{if(query.has('courtPlay'))setSection('summary');if(requested==='plays'||requested==='stats'||requested==='following'||requested==='preview')setSection(requested);const player=query.get('player'),quarter=Number(query.get('period'));if(player&&/^\d{1,12}$/.test(player)){setSelectedPlayer(player);setSection('stats');if(Number.isInteger(quarter)&&quarter>=1&&quarter<=20)setPeriod(quarter);}},0);return()=>clearTimeout(timer);},[]);

 const [feed,setFeed]=useState<BoxFeed|null>(initialFeed),[failed,setFailed]=useState(false),[now,setNow]=useState(()=>Date.now());
 useEffect(()=>{
  let active=true,busy=false;let controller:AbortController|undefined;
  async function update(){if(document.visibilityState==='hidden'||busy)return;busy=true;controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),25000);
   try{const r=await fetch('/api/nba/live/'+match.id,{cache:'no-store',credentials:'omit',signal:controller.signal});if(!r.ok)throw Error();const data=boxFeedSchema.parse(await r.json());if(active){if(data.data?.game.nbaId===match.id&&['live','final'].includes(data.data.game.state))setLiveStarted(true);setFeed(data);setFailed(data.status==='unavailable');setNow(Date.now());}}
   catch{if(active){setFailed(true);setNow(Date.now());}}finally{clearTimeout(timeout);busy=false;}
  }
  const first=setTimeout(()=>void update(),0),timer=setInterval(()=>void update(),LIVE_POLL_MS),resume=()=>{if(document.visibilityState==='visible')void update();};document.addEventListener('visibilitychange',resume);
  return()=>{active=false;controller?.abort();clearTimeout(first);clearInterval(timer);document.removeEventListener('visibilitychange',resume);};
 },[match.id,retry]);
 const age=feed?.fetchedAt?now-Date.parse(feed.fetchedAt):Infinity,data=age>=-5000&&(age<300000||feed?.data?.game.state==='final')&&feed?.data?.game.nbaId===match.id?feed.data:null,stale=failed||feed?.status!=='ready'||age>90000;
 const pending=match.status===1&&!liveStarted&&!data;
 const navigation=pending?<div className="segmented live-tracking-tabs" aria-label="Seguimiento del partido"><button className="selected" aria-pressed="true">Previa</button><button disabled title="Disponibles cuando comience el partido">Estad&iacute;sticas</button><button disabled title="Disponibles cuando comience el partido">Jugadas</button></div>:<div className="segmented live-tracking-tabs" aria-label="Seguimiento del partido">{([['summary','Resumen'],['stats','Estadísticas'],['plays','Jugadas'],['following','Mis jugadores'],['preview','Previa']] as const).map(([id,label])=><button key={id} className={section===id?'selected':''} aria-pressed={section===id} onClick={()=>setSection(id)}>{label}</button>)}</div>;
 const tracker=<ExplorerLineTracker match={match} identities={identities} live={{data,stale,fetchedAt:feed?.fetchedAt??null}}/>;
 if(section==='preview'||match.status===1&&!liveStarted&&!data)return <section className="live-boxscore prematch-workspace">{navigation}{tracker}<MatchPreview match={match} pending={match.status===1&&!liveStarted&&!data} onHistorical={onHistorical} onPlayers={onPlayers}/></section>;
 if(!data)return <section className="live-boxscore" aria-label="Estadísticas del partido">{navigation}{tracker}<section className="card live-box-empty"><h2>{match.status===3?'Resumen del partido':'Estadísticas del partido'}</h2>{match.status===3&&<p><strong>{match.away} {match.awayScore??'—'} – {match.homeScore??'—'} {match.home}</strong> · Final</p>}<p role="status">{!feed&&!failed?'Consultando las estadísticas de ambos equipos…':match.status===3?'El resultado está confirmado. No pudimos cargar las estadísticas individuales y las jugadas.':'Las estadísticas de este partido todavía no están disponibles.'}</p><div className="match-preview-actions"><button type="button" className="button subtle" onClick={()=>setRetry(n=>n+1)}>Actualizar estadísticas</button>{match.status===3&&!historicalFallback&&onHistorical&&<button type="button" className="button subtle" onClick={onHistorical}>Ver resumen histórico</button>}</div></section>{match.status===3&&historicalFallback}</section>;
 const game=data.game;
 const tablePeriod=section==='stats'?period:null;
 const tableTeams=tablePeriod===null?data.teams:data.teams.map(team=>({...team,players:team.players.map(p=>({...p,...periodStats(data.context?.plays??[],p,tablePeriod,team.code),minutes:null,steals:null,blocks:null,turnovers:null,fouls:null,plusMinus:null}))}));
 const columns:readonly StatField[]=tablePeriod!==null?(expanded?['points','rebounds','assists','fieldGoals','threes','freeThrows']:['points','rebounds','assists']):section==='summary'?['points','rebounds','assists','minutes']:section==='stats'&&expanded?fields:compactFields;
 const resting=/entretiempo|descanso|fin del/i.test(game.detail);
 const unavailableCourt=game.state==='final'?'Finalizado':resting?'En descanso':'';
 const closePlayer=()=>{setSelectedPlayer(null);const url=new URL(window.location.href);if(url.searchParams.has('player')){url.searchParams.delete('player');url.searchParams.delete('period');window.history.replaceState(window.history.state,'',url);}};
 const selectedTeam=data.teams.find(t=>t.players.some(p=>p.id===selectedPlayer));
 const person=selectedTeam?.players.find(p=>p.id===selectedPlayer);
 return <section className="live-boxscore match-live-center" style={{'--match-away':teamColors[game.away]??'var(--brand)','--match-home':teamColors[game.home]??'var(--chart-hit)'} as CSSProperties} data-state={game.state} data-fresh={!stale} aria-label="Estadísticas del partido en vivo">
  {navigation}
  {tracker}
  {person&&selectedTeam&&<MatchPlayerSheet key={person.id} competition={match.competition} data={data} person={person} initialPeriod={period!==null&&period<=matchPeriodCount(data)?period:null} onPlay={id=>{closePlayer();setFocusedPlay(id);setSection('plays');}} team={selectedTeam.code} status={person.didNotPlay&&game.state==='final'?'No participó':courtKnown(selectedTeam,game.state,stale)?person.onCourt?'En cancha':'Banco':unavailableCourt} profileId={nbaPlayerId(person.name,identities)} followKey={livePlayerKey(person,identities)} onClose={closePlayer} onCompare={onCompare&&((id)=>{closePlayer();onCompare(id);})}/>}

  <div className="match-auxiliary-tools"><MatchPlayerAlerts key={game.id} data={data} fresh={!stale}/>
  {(game.state==='final'||section==='summary'||section==='following')&&<div className="match-utility-row">{(section==='summary'||section==='following')&&<details key={section} className="live-following-disclosure" open={section==='following'||undefined}><summary>Mis jugadores en vivo</summary><LiveFollowing embedded games={[data]} fresh={!stale} competition={match.competition} identities={identities} onOpen={id=>{setPeriod(null);setSelectedPlayer(id);}}/></details>}{game.state==='final'&&<ShareMatchResult data={data}/>}</div>}
  </div>{section==='following'?null:section==='plays'?<LivePlays data={data} focusedPlay={focusedPlay} onPlayer={(id,quarter)=>{setPeriod(quarter);setSelectedPlayer(id);}}/>:<div className={'live-game-layout '+(section==='summary'?'is-overview':'is-boxscore')}>
   {section==='summary'&&<aside className="live-game-timeline"><LiveRecent fresh={!stale} key={data.game.nbaId??data.game.id} data={data} onFull={()=>setSection('plays')} onPlayer={id=>{setPeriod(null);setSelectedPlayer(id);}}/></aside>}
   <div className="live-game-main">{section==='summary'&&<div className="live-game-top"><LiveSummary data={data}/><MatchOnCourt data={data} stale={stale} onPlayer={id=>{setPeriod(null);setSelectedPlayer(id);}}/>{game.state==='final'&&<div className="live-box-leaders">{data.teams.map(t=><LiveLeader key={t.code} team={t}/>)}</div>}<button type="button" className="button subtle match-open-boxscore" onClick={()=>setSection('stats')}>Ver planilla completa →</button><details className="match-summary-detail"><summary>Evolución del marcador</summary><ScoreEvolution data={data}/></details><details className="match-summary-detail" onToggle={e=>setContextOpen(e.currentTarget.open)}><summary>Forma, cruces y planteles</summary>{contextOpen&&<MatchCourtCenter key={game.id} data={data} contextOnly onPlayer={id=>{setPeriod(null);setSelectedPlayer(id);}}/>}</details></div>}
  {section==='stats'&&<><div className="segmented match-periods" aria-label="Cuarto de las estadísticas">{[null,...Array.from({length:matchPeriodCount(data)},(_,i)=>i+1)].map(value=><button key={value??'all'} type="button" className={value===period?'selected':''} aria-pressed={value===period} onClick={()=>setPeriod(value)}>{periodLabel(value)}</button>)}</div><MatchLeaders period={tablePeriod} teams={tableTeams} onOpen={setSelectedPlayer}/>{tablePeriod!==null&&<small className="muted">— indica una estadística sin confirmar para este cuarto.</small>}</> }
  {section==='stats'&&<><div className="live-box-format">{section==='stats'&&<div className="segmented" aria-label="Formato de estadísticas"><button className={!expanded?'selected':''} aria-pressed={!expanded} onClick={()=>setExpanded(false)}>Esenciales</button><button className={expanded?'selected':''} aria-pressed={expanded} onClick={()=>setExpanded(true)}>Todas</button></div>}<small>* Titular{game.state==='live'&&!resting&&data.teams.some(team=>!courtKnown(team,game.state,stale))?' · Quintetos en cancha todavía no disponibles.':''}</small></div>
  <div className={'live-box-teams live-box-paired '+(section==='stats'?'is-stats ':'')+(section==='stats'&&expanded?'is-expanded':'is-compact')+' live-box-compact-rows live-box-unified'}>{tableTeams.map(t=><section className="card live-box-team" key={t.code} style={{'--team-color':teamColors[t.code]??'#6574ff'} as CSSProperties}><div className="live-box-team-title"><TeamLogo team={t.code} size={44}/><h3>{t.name}</h3><strong>{tablePeriod===null?t.score:data.context?.periods.find(row=>row.team===t.code)?.scores[tablePeriod-1]??'—'}</strong></div><p className="live-box-scroll-hint">Deslizá para ver todas las estadísticas →</p><div className="live-box-scroll" tabIndex={0} aria-label={'Deslizar estadísticas de '+t.name}><table><caption className="sr-only">Estadísticas individuales de {t.name}; titulares y suplentes</caption><thead><tr><th scope="col">Jugador</th>{columns.map(f=><th scope="col" className={f==='points'?'live-stat-points':''} key={f}>{headings[fields.indexOf(f)]}</th>)}</tr></thead><tbody>{playerGroups(t,game.state,stale).map(group=><Group identities={identities} data={data} team={t.code} key={group.title} players={group.players} originalPlayers={data.teams.find(team=>team.code===t.code)?.players??[]} title={group.title} columns={columns} showCourt={courtKnown(t,game.state,stale)} unavailableCourt={unavailableCourt} onOpen={setSelectedPlayer}/>)}<tr className="live-box-totals"><th scope="row">Total del equipo</th>{columns.map(f=><td className={f==='points'?'live-stat-points':''} key={f}>{tablePeriod!==null&&f==='points'?(data.context?.periods.find(row=>row.team===t.code)?.scores[tablePeriod-1]??'—'):tablePeriod!==null&&t.players.some(p=>!p.didNotPlay&&p[f]===null)?'—':['points','rebounds','assists','steals','blocks','turnovers','fouls'].includes(f)?t.players.reduce((n,p)=>n+(typeof p[f]==='number'?Number(p[f]):0),0):'—'}</td>)}</tr></tbody></table></div></section>)}</div></>}
</div></div>}

 </section>;
}
function LiveLeader({team}:{team:BoxData['teams'][number]}){
 const p=team.players.filter(p=>!p.didNotPlay).slice().sort((a,b)=>(b.points??0)-(a.points??0))[0];
 return <article className="live-leader-card">{p?<><Portrait person={p}/><div className="live-leader-copy"><small>Líder en puntos · {team.code}</small><strong>{p.name}</strong><div className="live-leader-numbers">{([['PTS',p.points],['REB',p.rebounds],['AST',p.assists]] as const).map(([label,value])=><span key={label}><b>{value??'—'}</b><small>{label}</small></span>)}</div></div></>:<p>Sin participación registrada.</p>}</article>;
}
function Group({players,originalPlayers,title,columns,showCourt,unavailableCourt,data,team,identities,onOpen}:{onOpen:(id:string)=>void;identities:Array<{id:string;name:string}>;data:BoxData;team:string;players:Person[];originalPlayers:Person[];title:string;columns:readonly StatField[];showCourt:boolean;unavailableCourt:string}){
 if(!players.length)return null;
 return <><tr className="live-box-group"><th colSpan={columns.length+1} scope="colgroup">{title}</th></tr>{players.map(p=><tr key={p.id} className={(p.didNotPlay?'live-box-dnp':'')+(showCourt&&p.onCourt?' live-box-on-court':'')}><th scope="row"><div className="live-player-cell"><Portrait person={p}/><div><span className="live-box-identity"><button type="button" className="live-box-name match-player-trigger" aria-haspopup="dialog" title={p.name} onClick={()=>onOpen(p.id)}>{p.name}</button>{p.starter&&<span className="live-box-starter" aria-label="Titular" title="Titular">*</span>}</span>{(showCourt||unavailableCourt==='En descanso')&&<small className={"live-box-court-label"+(showCourt&&p.onCourt?"":" is-inactive")}>{showCourt&&p.onCourt?<><i aria-hidden="true"/>En cancha</>:showCourt?"Banco":unavailableCourt}</small>}{p.didNotPlay&&<small>No participó</small>}</div><div className="sl-player-tools"><FollowButton item={livePlayerKey(p,identities)} name={p.name}/><SharePerformance person={originalPlayers.find(player=>player.id===p.id)??p} team={team} data={data}/></div></div></th>{columns.map(f=><td className={(['points','rebounds','assists'].includes(f)?'live-box-primary ':'')+(f==='points'?'live-stat-points':'')} key={f}>{f==='plusMinus'&&p.plusMinus!==null?(p.plusMinus>0?'+':'')+p.plusMinus:['fieldGoals','threes','freeThrows'].includes(f)?String(p[f]??'—').replace('-','/'):(p[f]??'—')}</td>)}</tr>)}</>;
}

function LiveSummary({data}:{data:BoxData}){
 const periods=data.context?.periods??[],count=Math.max(4,...periods.map(t=>t.scores.length));
 const values=data.teams.map(t=>[...(['fieldGoals','threes','freeThrows'] as const).map(key=>teamShooting(t,key)),...(['rebounds','assists','turnovers'] as const).map(key=>teamMetric(t,key))]);
 const display=(n:number|null)=>n===null?'—':n.toLocaleString('es-AR',{maximumFractionDigits:1});
 return <><section className="card live-summary"><h3>Parciales</h3><div className="table-scroll"><table className="history"><caption className="sr-only">Puntos por cuarto de ambos equipos</caption><thead><tr><th scope="col">Equipo</th>{Array.from({length:count},(_,i)=><th scope="col" key={i}>{i<4?'C'+(i+1):'TE'+(i-3)}</th>)}<th scope="col">T</th></tr></thead><tbody>{data.teams.map(t=><tr key={t.code}><th scope="row"><div className="match-period-team"><TeamLogo team={t.code} size={24}/><span>{t.name}</span><abbr title={t.name}>{t.code}</abbr></div></th>{Array.from({length:count},(_,i)=><td key={i}>{periods.find(p=>p.team===t.code)?.scores[i]??'—'}</td>)}<td><strong>{t.score}</strong></td></tr>)}</tbody></table></div>{!periods.length&&<small>Parciales pendientes de publicación.</small>}</section><section className="card live-comparison"><header><h3 className="live-comparison-title">Comparación de equipos</h3><div className="match-comparison-legend">{data.teams.map(t=><span key={t.code}><TeamLogo team={t.code} size={18}/>{t.code}</span>)}</div></header><div className="live-rate-comparison">{['Tiros de campo','Triples','Tiros libres','Rebotes','Asistencias','Pérdidas'].map((label,i)=>{
 const pair=values.map(v=>i<3?(v[i] as ReturnType<typeof teamShooting>)?.rate??null:v[i] as number|null),max=i<3?100:Math.max(...pair.map(n=>n??0),1);
 return <div key={label}><strong>{display(pair[0])}{i<3&&pair[0]!==null?'%':''}<meter min={0} max={max} value={pair[0]??0} aria-label={data.teams[0].code+' '+label} aria-valuetext={pair[0]===null?'Dato no disponible':display(pair[0])}/></strong><span>{label}</span><strong>{display(pair[1])}{i<3&&pair[1]!==null?'%':''}<meter min={0} max={max} value={pair[1]??0} aria-label={data.teams[1].code+' '+label} aria-valuetext={pair[1]===null?'Dato no disponible':display(pair[1])}/></strong></div>;
 })}</div></section></>;
}
function LivePlays({data,compact=false,focusedPlay,onPlayer}:{data:BoxData;compact?:boolean;focusedPlay:string|null;onPlayer:(id:string,period:number)=>void}){
 useEffect(()=>{if(!focusedPlay)return;const row=document.getElementById('match-play-'+focusedPlay);row?.scrollIntoView({block:'center'});row?.focus({preventScroll:true});},[focusedPlay]);
 const all=data.context?.plays??[];
 const start=compact?Math.max(0,all.length-12):0;
 const byPeriod=new Map<number,Array<{play:typeof all[number];scoring:boolean}>>();
 for(let index=all.length-1;index>=start;index--){
  const play=all[index],previous=all[index-1];
  const scoring=!!previous&&(play.awayScore>previous.awayScore||play.homeScore>previous.homeScore);
  const events=byPeriod.get(play.period)??[];
  events.push({play,scoring});
  byPeriod.set(play.period,events);
 }
 const targetPeriod=all.find(p=>p.id===focusedPlay)?.period;
 const shotIds=new Set(data.teams.flatMap(t=>t.players.flatMap(p=>playerShots(all,p.id,null).map(s=>s.id))));
 const periods=[...byPeriod.keys()].sort((a,b)=>a-b);
 return <section className="card live-play-feed"><h3>{compact?'Últimas jugadas':'Jugada a jugada'}</h3>{!byPeriod.size?<p>Las jugadas de este partido todavía no están disponibles.</p>:periods.map(period=><details key={period} open={period===targetPeriod||period===(periods.includes(data.game.period)?data.game.period:Math.max(...periods))}><summary className="quarter-heading"><svg className="quarter-toggle" width="14" height="18" viewBox="0 0 14 18" fill="none" aria-hidden="true"><path d="m4 6 3-3 3 3m-6 6 3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg><span className="quarter-title">{period<=4?'Cuarto '+period:'Tiempo extra '+(period-4)}</span>{data.teams.map(t=><span className="quarter-team" key={t.code}><TeamLogo team={t.code} size={24}/><span className="quarter-team-name">{t.name}</span><span className="quarter-team-code">{t.code}</span><b>{data.context?.periods.find(q=>q.team===t.code)?.scores[period-1]??'—'}</b></span>)}</summary><ol>{byPeriod.get(period)?.map(({play:p,scoring})=><li key={p.id} id={'match-play-'+p.id} tabIndex={p.id===focusedPlay?-1:undefined} className={(scoring?'is-scoring ':'')+(p.id===focusedPlay?'is-focused-play':'')}><time>{p.clock}</time>{p.team?<TeamLogo team={p.team} size={24}/>:<span/>}<span>{p.athleteId&&shotIds.has(p.id)?<button className="match-play-player" type="button" onClick={()=>onPlayer(p.athleteId!,p.period)}>{p.text}</button>:p.text}</span><strong>{p.awayScore}–{p.homeScore}</strong></li>)}</ol></details>)}</section>;
}

function LiveRecent({data,onFull,onPlayer,fresh}:{data:BoxData;onFull:()=>void;onPlayer:(id:string)=>void;fresh:boolean}){
 const [tab,setTab]=useState<'plays'|'teams'>('plays');
 const restoredPlay=useRef('');
 const [courtSelection,setCourtSelection]=useState<CourtSelection|null>(null);
 useEffect(()=>{const id=new URLSearchParams(window.location.search).get('courtPlay');if(!id||restoredPlay.current===data.game.id+':'+id||!data.context?.plays.some(p=>p.id===id))return;let active=true;queueMicrotask(()=>{if(active){restoredPlay.current=data.game.id+':'+id;setCourtSelection({id,plays:data.context!.plays});}});return()=>{active=false;};},[data.game.id,data.context]);
 const all=data.context?.plays??[],courtEvent=recentCourt(courtSelection?playbackFrame(all,courtSelection).plays:all,data.teams.map(t=>t.code)),{action}=courtEvent,recent=all.slice(-13,-1).reverse();
 const selectCourtPlay=(play:CourtPlay|null)=>{setCourtSelection(play?{id:play.id,plays:all.slice()}:null);if(!play){const url=new URL(window.location.href);if(url.searchParams.has("courtPlay")){url.searchParams.delete("courtPlay");window.history.replaceState(window.history.state,"",url);}}};
 function revealCourt(){const court=document.querySelector<HTMLElement>('[aria-label="Centro de cancha"]');if(!court)return;const reveal=()=>{if(!court.isConnected)return;const headers=[...document.querySelectorAll<HTMLElement>('.topbar,.match-sticky-score')].map(el=>el.getBoundingClientRect()).filter(rect=>rect.bottom>0&&rect.top<200);court.style.scrollMarginTop=Math.ceil(Math.max(0,...headers.map(rect=>rect.bottom))+16)+'px';court.scrollIntoView({block:'start',behavior:'instant'});};reveal();requestAnimationFrame(()=>requestAnimationFrame(reveal));}
 const playersById=new Map(data.teams.flatMap(team=>team.players.map(player=>[player.id,player] as const)));
 const person=action?.athleteId?playersById.get(action.athleteId):null;
 return <section className="live-recent-panel" data-match-state={data.game.state} data-feed-fresh={fresh} aria-label="Jugadas recientes"><div className="recent-panel-heading"><h3>Jugada a jugada</h3><small>{courtSelection?'Jugada seleccionada':data.game.state==='final'?'Finalizado':fresh?'En vivo':'Última lectura'}</small></div><header className={'recent-feature'+(action?.pointsAdded?' is-scoring':'')}><time>{action?.clock??'—'}<small>{action?.period?'C'+action.period:''}</small></time>{person?<Portrait person={person}/>:action?.team?<TeamLogo team={action.team} size={44}/>:<Pause size={30} aria-hidden="true"/>}<div>{action&&<EventMark play={action}/>}<p>{action?.text??'Esperando las primeras jugadas.'}</p><small>{action?data.game.away+' '+action.awayScore+' - '+data.game.home+' '+action.homeScore:''}</small></div></header>
 <div className="match-play-workspace"><div className="match-court-column" role="region" aria-label="Centro de cancha"><CourtPlayback key={data.game.nbaId??data.game.id} data={data} onPlayer={onPlayer} selection={courtSelection} onSelect={selectCourtPlay}/></div><div className="match-play-feed"><div className="match-feed-heading"><h4>Actividad reciente</h4><small>Más reciente primero</small></div>
 <div className="recent-switch" role="group" aria-label="Contenido del seguimiento reciente"><button className={tab==='plays'?'selected':''} aria-pressed={tab==='plays'} onClick={()=>setTab('plays')}>Jugadas</button><button className={tab==='teams'?'selected':''} aria-pressed={tab==='teams'} onClick={()=>setTab('teams')}>Equipos</button></div>
 {tab==='plays'?<><ol className="recent-action-list">{recent.map(p=>{const player=p.athleteId?playersById.get(p.athleteId):null;return <li key={p.id} className={p.pointsAdded?'is-scoring':''}><time>{p.clock}<small>{p.period<=4?'C'+p.period:'TE'+(p.period-4)}</small></time>{player?<Portrait person={player}/>:p.team?<TeamLogo team={p.team} size={36}/>:<span/>}<div><EventMark play={p}/><button type="button" className="recent-play-replay" aria-pressed={courtSelection?.id===p.id} aria-label={"Ver en cancha: "+p.text} onClick={()=>{selectCourtPlay(p);revealCourt();}}>{p.text}</button><small className="recent-event-score">{data.game.away} {p.awayScore} - {data.game.home} {p.homeScore}</small></div></li>;})}</ol>{!recent.length&&<p className="muted">No hay jugadas anteriores.</p>}<button className="button recent-full" onClick={onFull}>Ver todas las jugadas →</button></>:<div className="recent-team-stats">{['points','rebounds','assists','steals','blocks','turnovers'].map(key=><div key={key}><b>{teamMetric(data.teams[0],key as Parameters<typeof teamMetric>[1])??'—'}</b><span>{{points:'Puntos',rebounds:'Rebotes',assists:'Asistencias',steals:'Robos',blocks:'Bloqueos',turnovers:'Pérdidas'}[key]}</span><b>{teamMetric(data.teams[1],key as Parameters<typeof teamMetric>[1])??'—'}</b></div>)}<small>{data.teams[0].code} · {data.teams[1].code} · Totales individuales registrados</small></div>}
 </div></div></section>;
}
function EventMark({play}:{play:NonNullable<BoxData['context']>['plays'][number]}){
 const shot=courtShot(play);
 if(shot&&!shot.made)return <span className="recent-event-mark is-miss" role="img" title="Tiro fallado" aria-label="Tiro fallado"><CircleX size={18}/></span>;
 if(shot?.made)return <b className="recent-event-mark is-score" aria-label={shot.value+' puntos anotados'}>+{shot.value}</b>;
 if(play.pointsAdded)return <b className="recent-event-mark is-score" aria-label={play.pointsAdded+' puntos anotados'}>+{play.pointsAdded}</b>;
 if(/\bfoul\b/i.test(play.text))return <span className="recent-event-mark is-foul" title="Falta"><Flag size={20}/></span>;
 if(/\bmisses\b/i.test(play.text))return <span className="recent-event-mark is-miss" title="Tiro fallado"><CircleX size={20}/></span>;
 if(/enters the game/i.test(play.text))return <span className="recent-event-mark" title="Cambio"><ArrowRightLeft size={20}/></span>;
 if(/rebound/i.test(play.text))return <span className="recent-event-mark is-neutral" title="Rebote"><RotateCcw size={18}/></span>;
 if(/time[ -]?out/i.test(play.text))return <span className="recent-event-mark is-neutral" title="Tiempo muerto"><Pause size={18}/></span>;
 return <span className="recent-event-spacer" aria-hidden="true"/>;
}

