'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import PlayConversation from './play-conversation';
import MomentComparison from './moment-comparison';
import type {BoxData} from '../lib/live-boxscore';
import {playbackFrame,type CourtSelection,type CourtPlay} from '../lib/court-playback';
import {recentCourt} from '../lib/recent-court';
import RecentCourtGraphic from './recent-court-graphic';
import styles from './court-playback.module.css';
export default function CourtPlayback({data,selection,onSelect,onPlayer}:{data:BoxData;selection:CourtSelection|null;onSelect:(p:CourtPlay|null)=>void;onPlayer:(id:string)=>void}){
 const [expanded,setExpanded]=useState(false),[tool,setTool]=useState<'conversation'|'compare'|null>(null);
 const dialog=useRef<HTMLDialogElement>(null),expandButton=useRef<HTMLButtonElement>(null);
 const all=data.context?.plays??[],frame=playbackFrame(all,selection),active=frame.action,index=active?all.findIndex(p=>p.id===active.id):-1;
 const current=recentCourt(frame.plays,data.teams.map(t=>t.code));
 const event=!selection&&data.game.state==='final'?{...current,shot:null,activity:null,timeout:false}:current;
 const game=selection&&active?{...data.game,awayScore:active.awayScore,homeScore:active.homeScore,clock:active.clock,period:active.period,state:active.id===all.at(-1)?.id&&data.game.state==='final'?'final' as const:'live' as const}:data.game;
 useEffect(()=>{if(!expanded)return;const el=dialog.current;el?.showModal();const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el?.close();document.body.style.overflow=previous;};},[expanded]);
 const closeExpanded=()=>{setExpanded(false);requestAnimationFrame(()=>expandButton.current?.focus());};
 const content=<div className={styles.workspace}>
 <header className={styles.toolbar}><strong>{selection?'Revisando jugada':data.game.state==='final'?'Partido finalizado':'Jugada en vivo'}</strong><div><button type="button" aria-expanded={tool==='compare'} onClick={()=>setTool(tool==='compare'?null:'compare')}>Comparar tramos</button><button type="button" disabled={!active} aria-expanded={tool==='conversation'} onClick={()=>setTool(tool==='conversation'?null:'conversation')}>Conversar jugada</button>{selection&&<button type="button" onClick={()=>onSelect(null)}>Volver al {data.game.state==='final'?'final':'directo'}</button>}{expanded?<button type="button" onClick={closeExpanded}>Cerrar cancha</button>:<button type="button" ref={expandButton} onClick={()=>setExpanded(true)}>Ampliar cancha</button>}</div></header>
 <div className={styles.visual}>
 {tool==='compare'&&<MomentComparison key={selection?.id??'all'} data={data} active={selection?active:undefined}/>}
 {tool==='conversation'&&active&&data.game.nbaId&&<PlayConversation key={active.id} match={data.game.nbaId} play={active}/>}
 <RecentCourtGraphic event={event} teams={data.teams} game={game} onPlayer={id=>{setExpanded(false);onPlayer(id);}} frame={{plays:frame.plays,throughId:active?.id??''}} onSelect={onSelect}/>
 {selection&&<><div className={styles.transport}><button type="button" disabled={index<=0} onClick={()=>onSelect(all[index-1])}>← Anterior</button><span>{active?'C'+active.period+' · '+active.clock:'Sin jugadas'}</span><button type="button" disabled={index<0||index>=all.length-1} onClick={()=>onSelect(all[index+1])}>Siguiente →</button></div><p className={styles.note} role="status">Estás revisando una jugada seleccionada.{frame.missing?' Se conserva la jugada de tu selección.':''}</p></>}
 </div></div>;
 return <section aria-label="Reproducción de jugadas" data-replaying={selection?true:undefined} className={styles.root}>{expanded?<><button type="button" onClick={()=>setExpanded(false)}>Volver a la cancha del partido</button>{createPortal(<dialog ref={dialog} className={styles.dialog} aria-label="Cancha ampliada" onCancel={closeExpanded}>{content}</dialog>,document.body)}</>:content}</section>;
}
