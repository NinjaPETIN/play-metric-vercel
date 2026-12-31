'use client';
import {useEffect,useState} from 'react';
import {Clock3,CalendarDays,Trophy} from 'lucide-react';
import {loadCachedData} from '../lib/client-data-cache';
import type {MatchPreviewData} from '../lib/match-preview';
import type {ScheduledGame} from './calendar-panel';
import {competitions} from '../lib/competitions';
import {playerPath} from '../lib/player-path';
import MatchAvailability from './match-availability';
import MatchMarketLines from './match-market-lines';
import TeammateComparison from './teammate-comparison';
import TeamLogo from './team-logo';
import Portrait from './match-player-portrait';
import MatchCountdown from './match-countdown';
const format=(value:number|null)=>value===null?'—':value.toLocaleString('es-AR',{maximumFractionDigits:1,minimumFractionDigits:1});
export default function MatchPreview({match,onHistorical,onPlayers,pending=false}:{match:ScheduledGame;onHistorical?:()=>void;onPlayers?:()=>void;pending?:boolean}){
 const [venue,setVenue]=useState<'all'|'split'>('all');
 const [data,setData]=useState<MatchPreviewData|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;loadCachedData<MatchPreviewData>('/api/nba/preview/'+match.id+(venue==='split'?'?venue=split':'')).then(d=>{if(active)setData(d);}).catch(()=>{if(active)setFailed(true);});return()=>{active=false;};},[match.id,venue]);
 const teams=[match.away,match.home],time=match.startsAt?new Date(match.startsAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' ARG':'Horario a confirmar';
 return <section className="prematch-preview" aria-label="Previa del encuentro"><details className="forecast-legacy-context"><summary>Forma, plantillas e historial</summary>
 <div className="prematch-notice"><Clock3 size={22}/><b>{pending?'Todo listo para el salto inicial':'El encuentro, en contexto'}</b><span>{pending?'El marcador y las jugadas aparecerán aquí cuando comience el partido.':'Resultados históricos anteriores a este encuentro.'}</span></div>
 {failed&&<p className="prematch-data-note" role="status">El historial no está disponible por el momento. El seguimiento del partido se actualiza automáticamente.</p>}
 <div className="prematch-board"><div className="prematch-main">
 <section className="card prematch-form"><header className="sl-preview-filter"><h2>Así llegan al partido</h2><div className="segmented" aria-label="Condición del historial"><button className={venue==='all'?'selected':''} aria-pressed={venue==='all'} onClick={()=>{if(venue==='all')return;setData(null);setFailed(false);setVenue('all');}}>General</button><button className={venue==='split'?'selected':''} aria-pressed={venue==='split'} onClick={()=>{if(venue==='split')return;setData(null);setFailed(false);setVenue('split');}}>Local y visitante</button></div></header><div className="prematch-team-form">{teams.map(team=>{const row=data?.teams.find(t=>t.team===team);return <article key={team}><TeamLogo team={team} size={50}/><div><h3>{team}</h3><small>{venue==='all'?'Últimos 5 partidos':team===match.home?'Últimos 5 de local':'Últimos 5 de visitante'}</small><div className="calendar-form"><span>{row?.recent?.length?row.recent.map(g=><a className={'match-form-result '+(g.result==='V'?'win':'loss')} href={'/partidos/'+g.id+'?matchTab=live'} key={g.id} aria-label={team+' '+g.score+' a '+g.against+' contra '+g.opponent}><b>{g.result} · {g.opponent}</b><small>{g.score}–{g.against}</small></a>):row?.form.length?row.form.map((r,i)=><i key={i} className={r==='V'?'win':'loss'}>{r}</i>):<span className="prematch-placeholder">{data?'Sin registros':failed?'No disponible':'Cargando…'}</span>}</span></div><p>Descanso: {row?.restDays===undefined||row.restDays===null?'Sin registros':row.restDays+' '+(row.restDays===1?'día':'días')}</p></div></article>;})}</div>
 <div className="prematch-comparisons">{([['points','Puntos por partido'],['rebounds','Rebotes'],['assists','Asistencias']] as const).map(([key,label])=>{const a=data?.teams[0]?.[key]??null,b=data?.teams[1]?.[key]??null,max=Math.max(a??0,b??0,1);return <div key={key}><b>{format(a)}</b><div><span>{label}</span><div className="prematch-paired-bars"><meter min={0} max={max} value={a??0} aria-label={match.away+' '+label}/><meter min={0} max={max} value={b??0} aria-label={match.home+' '+label}/></div></div><b>{format(b)}</b></div>;})}</div>
 <p className="prematch-data-note">Promedios de temporada · Historial disponible{data?' · '+data.season+'/'+String(data.season+1).slice(-2):''}</p><small className="prematch-data-note">Rebotes y asistencias: totales individuales de partidos completos registrados{data?' · '+data.teams.map(t=>t.team+': '+t.boxGames+' PJ').join(' / '):''}.</small>
 <div className="prematch-meetings"><h3>Últimos cruces</h3>{data?.meetings.length?data.meetings.map(g=><div key={g.id}><TeamLogo team={g.away} size={24}/><b>{g.away}</b><strong>{g.awayScore}</strong><span>-</span><b>{g.home}</b><strong>{g.homeScore}</strong><TeamLogo team={g.home} size={24}/><time>{new Date(g.date+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short'})}</time></div>):<p>{data?'Sin cruces registrados en esta competición.':failed?'Cruces no disponibles.':'Consultando cruces…'}</p>}</div>
 </section>
 <section className="card prematch-players"><header><h2>Jugadores a seguir</h2><small>Historial · No confirma titulares</small></header><div>{teams.map(team=>{const p=data?.teams.find(t=>t.team===team)?.leader;return <article key={team}>{p?<><Portrait person={p}/><div><div className="prematch-player-name"><TeamLogo team={team} size={26}/><b>{p.name}</b></div><small>Promedios de temporada · {p.n} PJ</small><div className="prematch-player-numbers">{([['PTS',p.points],['REB',p.rebounds],['AST',p.assists]] as const).map(([label,value])=><span key={label}><small>{label}</small><b>{format(value)}</b></span>)}</div><a href={playerPath(p)}>Ver perfil →</a></div></>:<><TeamLogo team={team} size={54}/><div><b>{team}</b><p>{data?'Todavía no hay promedios completos disponibles.':failed?'Historial no disponible.':'Cargando jugadores…'}</p></div></>}</article>;})}</div></section>
 <section className="card prematch-rotation"><h2>Cambios en minutos</h2>
  {teams.map(team=>{
   const rotation=data?.teams.find(row=>row.team===team)?.rotation;
   return <div key={team}><h3><TeamLogo team={team} size={22}/> {team}</h3>
   {rotation?.length?<ul>{rotation.map(player=><li key={player.id}><a href={playerPath(player)}>{player.name}</a>
    <strong>{format(player.prior)} → {format(player.recent)} min</strong>
    <small>{player.priorGames} PJ anteriores · {player.recentGames} recientes</small></li>)}</ul>:
    <p>{data?'Sin cambios de al menos 2 minutos con muestra suficiente.':failed?'Historial no disponible.':'Consultando minutos…'}</p>}</div>;
  })}
 </section>
 {pending&&<MatchMarketLines key={match.id} id={match.id}/>}
 {data&&teams.map(team=><TeammateComparison key={[team,match.id].join(':')} team={team} season={data.season} competition={match.competition} before={match.date}/>)}
 </div><aside className="prematch-side"><section className="card prematch-info"><h2>Datos del encuentro</h2><p><TeamLogo team={match.away} size={22}/><b>{match.away} @ {match.home}</b><TeamLogo team={match.home} size={22}/></p><dl><div><dt><CalendarDays size={17}/>Inicio</dt><dd>{time}</dd></div><div><dt><Trophy size={17}/>Competición</dt><dd>{competitions[match.competition].label}</dd></div></dl></section>
 <MatchAvailability key={match.id} id={match.id} away={match.away} home={match.home} date={match.date} season={data?.season} competition={match.competition}
  leaders={data?Object.fromEntries(data.teams.map(team=>[team.team,team.leader??undefined])):undefined}/>
 <section className="card prematch-court"><svg viewBox="0 0 94 50" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth=".4"><rect x="2" y="2" width="90" height="46"/><path d="M47 2v46M2 17h18v16H2M92 17H74v16h18"/><circle cx="47" cy="25" r="6"/><path d="M2 5h10a24 24 0 0 1 0 40H2M92 5H82a24 24 0 0 0 0 40h10"/></g></svg><div><i/><b>{pending?<MatchCountdown startsAt={match.startsAt}/>: 'El juego, en contexto'}</b><small>{pending?'Seguí el partido desde este panel':'Explorá el historial del encuentro'}</small></div></section>
 </aside></div>{(onHistorical||onPlayers)&&<div className="match-preview-actions">{onHistorical&&<button className="button subtle" onClick={onHistorical}>Resumen histórico</button>}{onPlayers&&<button className="button subtle" onClick={onPlayers}>Explorador</button>}</div>}
 </details></section>;
}
