'use client';
import {useState} from 'react';
import dynamic from 'next/dynamic';
import type {Player} from '../../lib/data';
import type {Game} from '../../lib/analytics';
import {summarizeGames,markets} from '../../lib/analytics';
import type {TeamGame} from '../../lib/nba-snapshot';
import {competitions} from '../../lib/competitions';
import type {ResearchSelection} from '../../lib/editorial-research';
import {researchPath} from '../../lib/editorial-research';
import type {EliteConfig} from '../../lib/elite-library';
import {useResearchIdentity,fmt} from './data';
import ResearchTabs from './tabs';
import ResearchPlaceholder from './research-placeholder';
import SaveStatistic from './save-statistic';
import styles from './editorial.module.css';
const loading=()=> <ResearchPlaceholder/>;
const SamplePair=dynamic(()=>import('../sample-pair'),{loading});
const ScenarioLab=dynamic(()=>import('../scenario-lab'),{loading});
const PlayerHistory=dynamic(()=>import('../player-history'),{loading});
const ShareAnalysis=dynamic(()=>import('../share-analysis'),{loading});
const PlayerNextGame=dynamic(()=>import('../player-next-game'),{loading});
const PlayerMatchupContext=dynamic(()=>import('../player-matchup-context'),{loading});
const PlayerShootingProfile=dynamic(()=>import('../player-shooting-profile'),{loading});
const TeammateComparison=dynamic(()=>import('../teammate-comparison'),{loading});
const ComparableGames=dynamic(()=>import('../comparable-games'),{loading});
const PlayerNotes=dynamic(()=>import('../player-notes'),{loading});
const SavedAnalysisViews=dynamic(()=>import('../saved-analysis-views'),{loading});
const EliteSave=dynamic(()=>import('../elite-save'),{loading});
const GameReferenceHistory=dynamic(()=>import('../game-references').then(m=>m.GameReferenceHistory),{loading});
const SaveGameReference=dynamic(()=>import('../game-references').then(m=>m.SaveGameReference),{loading});
const AlternativeLines=dynamic(()=>import('../research-workspace').then(m=>m.AlternativeLines),{loading});
const PlayerTimeline=dynamic(()=>import('../research-workspace').then(m=>m.PlayerTimeline),{loading});
const OffensiveParticipation=dynamic(()=>import('../research-workspace').then(m=>m.OffensiveParticipation),{loading});
const PlayerPeriodComparison=dynamic(()=>import('../player-period-comparison'),{loading});
function Extra({title,children}:{title:string;children:React.ReactNode}){const [open,setOpen]=useState(false);return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>{title}</summary>{open&&children}</details>;}
type Tool='resumen'|'muestras'|'escenarios'|'partidos'|'contexto'|'guardado';
export default function RestoredTools({player,pool,games,season,line,selection,teamGames,onChange,onUseLine,initialTab='resumen',hideNav=false}:{initialTab?:Tool;hideNav?:boolean;player:Player;pool:Game[];games:Game[];season:number;line:number;selection:ResearchSelection;teamGames:TeamGame[];onChange:(next:ResearchSelection)=>void;onUseLine:(line:number,side:'over'|'under')=>void}){
 const [tab,setTab]=useState<Tool>(initialTab),identity=useResearchIdentity(),side=selection.side??'over',competition=selection.competition??'regular',excluded=selection.excluded??[],team=player.currentTeam??player.team;
 const config:EliteConfig={playerId:player.id,season,competition,history:'season',market:selection.market,line,side,venue:selection.venue,opponent:selection.opponent,minutes:selection.minutes,last:selection.last,sample:games.map(g=>g.gameId??g.date),excluded,teammate:'',teammateMode:'with',team:/^[A-Z]{2,4}$/.test(team)?team:null,variant:null};
 const filters=[selection.last?'L'+selection.last:'Temporada',selection.venue==='all'?'Todas las localías':selection.venue==='home'?'Local':'Visitante',selection.opponent==='all'?'Todos los rivales':selection.opponent,selection.minutes+'+ min',excluded.length?excluded.length+' excluidos':''].filter(Boolean).join(' · ');
 return <section className={styles.restoredTools} aria-label="Herramientas del análisis"><div className={styles.exportToolbar}><SaveStatistic returnTo={researchPath(selection)} player={player.id} market={selection.market} season={season} competition={competition}/><ShareAnalysis toolbar reference={{kind:selection.line===null?'automatic':'custom'}} name={player.name} playerId={player.id} team={team} teamCode={team} games={games} windowGames={pool} excluded={excluded} sampleKeys={games.map(g=>g.gameId??g.date)} market={selection.market} line={line} side={side} season={season} competition={competitions[competition].label} competitionKey={competition} filters={filters}/>{identity.tier==='elite'&&<EliteSave config={config} playerName={player.name}/>}</div>{!hideNav&&<ResearchTabs<Tool> label="Herramientas del jugador" value={tab} onChange={setTab} controls="mesa-tools-panel" items={[{value:'resumen',label:'Frecuencias'},{value:'muestras',label:'Comparar muestras'},{value:'escenarios',label:'Distribución y escenarios'},{value:'partidos',label:'Historial'},{value:'contexto',label:'Contexto'},{value:'guardado',label:'Mis herramientas'}]}/>}<div id="mesa-tools-panel" role="tabpanel" aria-label={tab==='partidos'?'Historial de la muestra':tab==='muestras'?'Comparar muestras':tab==='escenarios'?'Distribución y escenarios':tab==='guardado'?'Mis herramientas':tab==='contexto'?'Contexto del jugador':'Frecuencias históricas'}>
 {tab==='resumen'&&<div className={styles.frequencyGrid}>{[5,10,20,0].map(last=>{const rows=pool.slice(0,last||undefined).filter(g=>!excluded.includes(g.gameId??g.date)),s=summarizeGames(rows,selection.market,line,side);return <div key={last}><small>{last?'L'+last:'Temporada'}</small><strong>{s.rate===null?'—':Math.round(s.rate*100)+'%'}</strong><span>{s.hits}/{s.n} PJ{s.pushes?' · '+s.pushes+' empates':''}</span></div>;})}</div>}
 {tab==='muestras'&&<><SamplePair games={player.games.filter(g=>(!selection.from||g.date>=selection.from)&&(!selection.to||g.date<=selection.to))} market={selection.market} line={line} side={side} limit={selection.last} venue={selection.venue} opponent={selection.opponent} minutes={selection.minutes} excluded={excluded} pinned={selection.sample??[]} pending={false} sourceError="" onRetrySource={()=>{}} player={player.id} team={team} season={season} competition={competition}/><Extra title="Cambios entre períodos"><PlayerPeriodComparison games={pool} name={player.name} path={researchPath(selection)}/></Extra></>}
 {tab==='escenarios'&&<><ScenarioLab eliteConfig={identity.tier==='elite'?config:null} playerName={player.name} pool={pool} games={games} market={selection.market} line={line} side={side} limit={selection.last} excluded={excluded} player={player.id} team={team} season={season} competition={competition}/><Extra title="Líneas alternativas"><AlternativeLines games={games} market={selection.market} line={line}/></Extra><Extra title="Partidos comparables"><ComparableGames games={pool.filter(g=>!excluded.includes(g.gameId??g.date))} market={selection.market}/></Extra></>}
 {tab==='partidos'&&<><PlayerHistory games={pool.slice(0,selection.last||undefined)} excluded={excluded} onToggle={key=>onChange({...selection,excluded:excluded.includes(key)?excluded.filter(k=>k!==key):[...excluded,key].slice(-200)})} market={selection.market} line={line} side={side}/>{excluded.length>0&&<button className={styles.secondary} onClick={()=>onChange({...selection,excluded:[]})}>Volver a incluir {excluded.length} partidos</button>}</>}
 {tab==='contexto'&&<><PlayerNextGame player={player} market={selection.market} authenticated={!!identity.name} onUseLine={offer=>onUseLine(offer.line,offer.side==='Over'?'over':'under')}/><PlayerMatchupContext games={games} history={player.games} teamGames={teamGames} team={team} opponent={selection.opponent} onOpponent={opponent=>onChange({...selection,opponent})} season={season} competition={competition} market={selection.market} line={line} side={side}/><TeammateComparison team={team} season={season} competition={competition} playerId={player.id}/><Extra title="Perfil de tiro"><PlayerShootingProfile games={games}/></Extra><Extra title="Cronología"><PlayerTimeline games={player.games} playerName={player.name} team={team}/></Extra>{identity.name&&<Extra title="Participación ofensiva"><OffensiveParticipation player={player.id} season={season} competition={competition} games={games}/></Extra>}</>}
 {tab==='guardado'&&<><PlayerNotes key={player.id} id={player.id} name={player.name}/><SavedAnalysisViews/>{identity.name&&<><SaveGameReference playerId={player.id} team={team} market={selection.market} line={line} side={side} snapshot={{season,competition,history:'season',keys:games.map(g=>g.gameId??g.date),filters}}/><Extra title="Referencias guardadas"><GameReferenceHistory/></Extra></>}</>}
 </div><small className={styles.toolScope}>{markets[selection.market]} · {side==='over'?'Más de':'Menos de'} {fmt(line)} · {games.length} PJ</small></section>;
}
