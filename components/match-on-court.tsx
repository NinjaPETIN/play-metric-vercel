'use client';
import type {BoxData} from '../lib/live-boxscore';
import {courtKnown} from '../lib/boxscore-display';
import TeamLogo from './team-logo';
import Portrait from './match-player-portrait';
export default function MatchOnCourt({data,stale,onPlayer}:{data:BoxData;stale:boolean;onPlayer:(id:string)=>void}){
 if(data.game.state!=='live')return null;
 const confirmed=data.teams.every(team=>courtKnown(team,data.game.state,stale));
 return <section className="match-on-court" aria-label="Jugadores en cancha"><header><h3>En cancha</h3><small>{stale?'Última lectura':confirmed?'Quintetos confirmados':'Esperando confirmación'}</small></header><div className="match-on-court-teams">{data.teams.map(team=>{
  const known=courtKnown(team,data.game.state,stale);
  return <section key={team.code}><h4><TeamLogo team={team.code} size={24}/>{team.name}</h4>{known?<><div className="match-court-player-head" aria-hidden="true"><span>Jugador</span><span>PTS</span><span>REB</span><span>AST</span></div><ul>{team.players.filter(p=>p.onCourt).map(p=><li key={p.id}><button type="button" onClick={()=>onPlayer(p.id)}><Portrait person={p}/><span className="match-court-player-name">{p.name}</span><b>{p.points??'—'}</b><span>{p.rebounds??'—'}</span><span>{p.assists??'—'}</span></button></li>)}</ul></>:<p>{stale?'Actualizando el quinteto.':'La fuente todavía no confirmó quiénes están en cancha.'}</p>}</section>;
 })}</div></section>;
}
