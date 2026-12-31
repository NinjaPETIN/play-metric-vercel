'use client';
import {type ReactNode} from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {ArrowUpRight} from 'lucide-react';
import type {Player} from '../../lib/data';
import type {ResearchSelection} from '../../lib/editorial-research';
import {researchSummary,researchSample} from '../../lib/editorial-research';
import {markets} from '../../lib/analytics';
import {homeNextGame} from '../../lib/workspace-home';
import {defenseContext} from '../../lib/home-signals';
import {matchupGrade} from '../../lib/team-defense';
import {positionLabels} from '../../lib/position-defense';
import {teamNames} from '../../lib/team-overview';
import {competitions} from '../../lib/competitions';
import Portrait from '../catalog-table-portrait';
import TeamLogo from '../team-logo';
import PlayerInjuryBadge from '../player-injury-badge';
import {useReadingPreferences} from '../reading-preferences';
import useWorkspaceCalendar from './use-workspace-calendar';
import useDefenseFeed from './use-defense-feed';
import {fmt} from './data';
import ActionMenu from '../action-menu';
import css from './player-analysis-header.module.css';
const ShareAnalysis=dynamic(()=>import('../share-analysis'));
const positions:Record<string,string>={G:'Base / Escolta',PG:'Base',SG:'Escolta',F:'Alero',SF:'Alero',PF:'Ala-pívot',C:'Pívot',Guard:'Base / Escolta',Forward:'Alero',Center:'Pívot'};

export default function PlayerAnalysisHeader({player,selection,season,actions}:{player:Player;selection:ResearchSelection;season:number;actions:ReactNode}){
 const {now}=useReadingPreferences(),calendar=useWorkspaceCalendar(),team=player.currentTeam??player.team,competition=selection.competition??'regular';
 const candidates=(calendar.data?.season===season?calendar.data.games:[]).filter(g=>g.competition===competition),game=selection.contextGame?candidates.find(g=>g.id===selection.contextGame&&[g.home,g.away].includes(team))??null:homeNextGame(candidates,team,now),opponent=game?(game.home===team?game.away:game.home):null;
 const defense=useDefenseFeed(season,competition,!!opponent),context=opponent?defenseContext(player,opponent,selection.market,defense.total,defense.positions):null;
 const summary=researchSummary(player,selection),side=selection.side??'over',grade=context?matchupGrade([context.rank],selection.market,side):null,seasonSummary=researchSummary(player,{...selection,last:0,venue:'all',opponent:'all',minutes:0,from:undefined,to:undefined,sample:undefined,excluded:[]});
 const filters=[selection.last?'L'+selection.last:'Temporada',selection.venue==='all'?'':selection.venue==='home'?'Local':'Visitante',selection.opponent==='all'?'':'vs. '+selection.opponent,selection.minutes?selection.minutes+'+ min':'',selection.from?'Desde '+selection.from:'',selection.to?'Hasta '+selection.to:'',selection.excluded?.length?selection.excluded.length+' excluidos':'',selection.sample?.length?'Selección de '+selection.sample.length+' PJ':''].filter(Boolean).join(' · ');
 const position=positions[player.position]??player.position??player.profile?.position;
 return <header className={css.hero} aria-label="Resumen del jugador"><div className={css.top}><div className={css.identity}><span className={css.portrait}><Portrait card id={player.id} name={player.name}/></span><div><div className={css.name}><h1>{player.name}</h1><PlayerInjuryBadge playerId={player.id} team={team}/></div><p><TeamLogo team={team} size={17}/>{teamNames[team]??team}</p>{position&&<small>{position} · {season}/{String(season+1).slice(-2)}</small>}</div></div><div className={css.actions}>{actions}<ActionMenu label="Más acciones del jugador"><ShareAnalysis cardOnly initialDefense={context&&opponent?{opponent,rank:context.rank,basis:context.group?positionLabels[context.group]:'Equipo completo'}:undefined} reference={{kind:selection.line===null?'automatic':'custom'}} name={player.name} playerId={player.id} team={teamNames[team]??team} teamCode={team} position={player.position} games={summary.games} seasonGames={player.games} nextGame={game?.startsAt&&opponent?{startsAt:game.startsAt,opponent,home:game.home===team}:undefined} windowGames={researchSample(player,{...selection,last:0,excluded:[]})} excluded={selection.excluded} sampleKeys={summary.games.map(g=>g.gameId??g.date)} market={selection.market} line={summary.line} side={side} season={season} competition={competitions[competition].label} competitionKey={competition} filters={filters} initialRival={opponent??undefined}/></ActionMenu></div></div>
 <div className={css.bottom}><dl className={css.metrics}><div><dt>Promedio · muestra</dt><dd>{fmt(summary.average)}<small>{summary.n} PJ · {markets[selection.market]}</small></dd></div><div><dt>Referencia {selection.line===null?'automática':'manual'}</dt><dd>{side==='over'?'Más':'Menos'} {fmt(summary.line)}<small>{markets[selection.market]}</small></dd></div><div><dt>Frecuencia histórica</dt><dd data-tone={summary.rate!==null&&summary.rate>=.6?'up':'neutral'}>{summary.rate===null?'—':fmt(summary.rate*100,0)+'%'}<small>{summary.hits}/{summary.n} PJ · {summary.pushes} iguales</small></dd></div><div><dt>Promedio · temporada</dt><dd>{fmt(seasonSummary.average)}<small>{seasonSummary.n} PJ · sin filtros</small></dd></div></dl><div className={css.matchup}>{game&&opponent?<><Link className={css.fixture} href={'/partidos/'+game.id+'?matchTab=live&liveSection=preview'}><TeamLogo team={opponent} size={27}/><span className={css.fixtureText}><strong>{game.home===team?'vs.':'@'} {opponent}</strong><time dateTime={game.startsAt??undefined}>{game.startsAt?new Date(game.startsAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' ARG':game.date}</time></span><ArrowUpRight size={16}/></Link><details className={css.grade}><summary><span>Cruce defensivo</span><b data-grade={grade}>{grade??'—'}</b></summary>{context?<p>{context.group?positionLabels[context.group]:'Equipo completo'} · {fmt(context.rank.average)} {markets[selection.market].toLowerCase()} permitidos por partido · {context.rank.rank}.º de {context.rank.teams} (1.º = menos permite) · {context.rank.games} PJ. {side==='over'?'Más':'Menos'} de {fmt(summary.line)}. La letra describe qué tan favorable es el ranking para esa dirección; no es una probabilidad.</p>:<p>{defense.busy?'Consultando defensa…':'Sin muestra defensiva suficiente para este mercado.'}{defense.failed&&<button type="button" onClick={defense.reload}>Reintentar</button>}</p>}</details></>:<p className={css.noGame}>{calendar.busy?'Consultando próximo partido…':calendar.error?'Calendario no disponible.':'Sin próximo partido en esta temporada.'}{calendar.error&&<button type="button" onClick={calendar.reload}>Reintentar</button>}</p>}</div></div></header>;
}
