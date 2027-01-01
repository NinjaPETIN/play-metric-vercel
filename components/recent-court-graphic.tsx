'use client';

import {useId,useRef,useState} from 'react';
import type {BoxData} from '../lib/live-boxscore';
import type {recentCourt} from '../lib/recent-court';
import VisualMarkupEditor from './visual-markup';
import TeamLogo from './team-logo';
import Portrait from './match-player-portrait';
import {courtPlayLabel} from '../lib/court-playback';
import {courtParticipant,courtShotDetails} from '../lib/court-shot-details';
import type {CourtPlay} from '../lib/court-playback';
import styles from './recent-court-graphic.module.css';

const coordinateNumber = new Intl.NumberFormat('es-AR', {maximumFractionDigits: 2});

export default function RecentCourtGraphic({event,teams,game,onPlayer,frame,onSelect}:{event:ReturnType<typeof recentCourt>;teams:BoxData['teams'];game:BoxData['game'];onPlayer:(id:string)=>void;frame?:{plays:CourtPlay[];throughId:string};onSelect?:(play:CourtPlay)=>void}){
 const {action,timeout,timeoutTeam,shot,activity}=event;
 const floorId='court-floor-'+useId().replace(/:/g,'');
 const markupSurface=useRef<HTMLDivElement>(null);
 const [replay,setReplay]=useState(0),[perspective,setPerspective]=useState(false);
 const details=courtShotDetails(shot,teams),activityDetails=activity?courtParticipant(activity.play,teams):null;
 const rightBasket=(shot?details?.team?.code:activity?.basketTeam)===game.home;
 const location=shot?(shot.value===1?null:shot.play.shotLocation):activity?.location;
 // The feed measures X across the court and Y from the basket.
 const startX=location?7+.92*location.y:17;
 const startY=location?2+.92*location.x:17;
 const coordinates=location?`X: ${coordinateNumber.format(location.x)} · Y: ${coordinateNumber.format(location.y)} pies`:null;
 const ended=game.state==='final'&&!shot&&!activity;
 const outcome=shot?(shot.value===1?'Tiro libre ': 'Tiro ')+(shot.made?'anotado':'fallado'):activity?courtPlayLabel(activity.play):ended?'Partido finalizado':'Jugada actual';
 const clock=(shot?.play??activity?.play)?.clock;
 const timeoutName=teams.find(team=>team.code===timeoutTeam)?.name;
 const trajectory=shot?.made
  ? `M ${startX} ${startY} Q ${Math.max(startX,11)} ${Math.min(startY,25)-9} 7 25 L 5 27`
  : `M ${startX} ${startY} Q ${Math.max(startX,13)} ${Math.min(startY,22)-9} 9 24 Q 12 20 15 16`;

 const basketState=shot?(shot.made?'made':'missed'):timeout?'timeout':activity?.kind??'idle';
 const eventId=shot?.play.id??activity?.play.id;
 return <figure className={'recent-court'+(timeout?' is-timeout':'')}>
  <div className={styles.eventState} data-court-state={basketState} role="status"><i aria-hidden="true"/><strong>{timeout?'Tiempo muerto':shot||activity?outcome:ended?'Partido finalizado':action?courtPlayLabel(action):'Esperando jugada'}</strong><span>{action?'C'+action.period+' · '+action.clock:''}</span></div>
  <div className={styles.cameraControls} role="group" aria-label="Vista de la cancha"><button type="button" aria-pressed={perspective} onClick={()=>setPerspective(true)}>Perspectiva</button><button type="button" aria-pressed={!perspective} onClick={()=>setPerspective(false)}>Desde arriba</button></div>
  <div className={styles.stage+(perspective?' '+styles.perspective:'')}>
  <div ref={markupSurface} className={styles.markupSurface}><svg key={eventId?`${eventId}:${basketState}:${startX}:${startY}:${replay}`:'court-idle'} viewBox="0 0 94 50" data-basket-state={basketState} role="img" data-current-play={action?.id} aria-label={timeout?'Cancha durante el tiempo muerto':[outcome,coordinates].filter(Boolean).join(' · ')}>
   <defs><linearGradient id={floorId} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c99a65"/><stop offset=".5" stopColor="#e4bf8a"/><stop offset="1" stopColor="#c8945d"/></linearGradient><pattern id={floorId+'-boards'} width="12" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h12M0 5h12M6 0v5" stroke="#825d35" strokeWidth=".12" opacity=".3"/></pattern></defs>
   <rect width="94" height="50" rx="1" fill={'url(#'+floorId+')'}/><rect width="94" height="50" rx="1" fill={'url(#'+floorId+'-boards)'}/><rect x="3" y="17" width="18" height="16" fill="#20345255"/><rect x="73" y="17" width="18" height="16" fill="#20345255"/>
   <g fill="none" stroke="white" strokeWidth=".45" opacity=".85">
    <rect x="3" y="2" width="88" height="46"/><path d="M47 2v46"/><circle cx="47" cy="25" r="6"/>
    <path d="M3 17h18v16H3M91 17H73v16h18"/><circle cx="21" cy="25" r="6"/><circle cx="73" cy="25" r="6"/>
    <path d="M3 5h10a24 24 0 0 1 0 40H3M91 5H81a24 24 0 0 0 0 40h10M6 22v6m82-6v6"/>
    <circle cx="7" cy="25" r=".8"/><circle cx="87" cy="25" r=".8"/>
   </g>
   {shot&&<g className={shot.made?styles.boardMade:styles.boardMissed} data-basket-signal={shot.made?'made':'missed'}><path d={rightBasket?'M88 21v8':'M6 21v8'} strokeWidth="1.2" stroke="currentColor"/><circle cx={rightBasket?87:7} cy="25" r="2.8" fill="none" stroke="currentColor" strokeWidth=".8"/></g>}
   <text x="47" y="26" textAnchor="middle" fill="white" fontSize="3" fontWeight="700">STATLANE</text>
   {shot&&location&&<g data-current-shot={shot.play.id} transform={rightBasket?'translate(94 0) scale(-1 1)':undefined} key={shot.play.id+':'+shot.made} className={shot.made?'court-shot-made':'court-shot-missed'}>
    {location&&<>
     <path d={trajectory} fill="none" stroke="currentColor" strokeWidth=".38" strokeDasharray="1.15 1.1" opacity=".75"/>
     <circle cx={startX} cy={startY} r="1.7" fill="currentColor" stroke="white" strokeWidth=".55"/>
    </>}
    {shot.made?<circle className={styles.basketPulse} cx="7" cy="25" r="2.9" fill="none" stroke="currentColor" strokeWidth=".65"/>:
     <path d="m11 22 3 3m0-3-3 3" fill="none" stroke="currentColor" strokeWidth=".85" strokeLinecap="round"/>}
    <circle className="court-flight-ball" r="1.25" fill="#ffac59" stroke="#fff1df" strokeWidth=".25">
     <animateMotion path={trajectory} dur="1.1s" fill="freeze"/>
     <animate attributeName="opacity" values="1;1;0" keyTimes="0;.93;1" dur="1.1s" fill="freeze"/>
    </circle>
   </g>}
   {activity&&location&&<g data-current-event={activity.play.id} data-event-kind={activity.kind} className={styles.actionMarker} transform={rightBasket?'translate(94 0) scale(-1 1)':undefined}>
    <title>{courtPlayLabel(activity.play)+' · Ubicación informada por el proveedor · '+coordinates}</title>
    <circle className={styles.actionPulse} cx={startX} cy={startY} r="3.2" fill="none" stroke="currentColor" strokeWidth=".55"/>
    <circle cx={startX} cy={startY} r="2.15" fill="currentColor" stroke="white" strokeWidth=".55"/>
    {activity.kind==='rebound'?<path d={`M${startX-1} ${startY+.65}v-1.4m-.5.5.5-.5.5.5m1 1.4V${startY-.65}m-.5 1 .5.5.5-.5`} fill="none" stroke="white" strokeWidth=".35" strokeLinecap="round" strokeLinejoin="round"/>:<circle cx={startX} cy={startY} r=".65" fill="white"/>}
   </g>}
  </svg></div>
  {shot&&details&&!timeout&&<button type="button" className={styles.shotCard+(rightBasket?' '+styles.cardLeft:'')} disabled={!details.person} onClick={()=>{if(details.person)onPlayer(details.person.player.id);}} aria-label={details.person?'Ver ficha de '+details.person.player.name:'Detalle del tiro'}>
   <strong>{details.person?.player.name??details.team?.name??'Lanzamiento'}</strong>
   <span className={styles.shotOutcome}>{shot.value===1?'Tiro libre':shot.value===3?'Triple':'Doble'} · {shot.made?'Anotado':'Fallado'} <time>{shot.play.clock}</time></span>
   <span className={styles.shotBody}><span><b>{details.label}</b><small>{coordinates??'Ubicación no publicada'}</small></span>{details.person?<Portrait person={details.person.player}/>:details.team?<TeamLogo team={details.team.code} size={40}/>:null}</span>
  </button>}
  {activity&&activityDetails&&!timeout&&<button type="button" data-court-activity-card={activity.kind} className={styles.shotCard+' '+styles.activityCard+(rightBasket?' '+styles.cardLeft:'')} disabled={!activityDetails.person} onClick={()=>{if(activityDetails.person)onPlayer(activityDetails.person.player.id);}} aria-label={activityDetails.person?'Ver ficha de '+activityDetails.person.player.name:'Detalle de la jugada'}>
   <strong>{activityDetails.person?.player.name??activityDetails.team?.name??'Jugada del partido'}</strong>
   <span className={styles.shotOutcome}>{courtPlayLabel(activity.play)} <time>{activity.play.clock}</time></span>
   <span className={styles.shotBody}><span><b>{activity.kind==='turnover'?'Balón perdido':'Balón recuperado'}</b><small title={coordinates??undefined}>{coordinates?'Ubicación informada':'Ubicación no publicada'}</small></span>{activityDetails.person?<Portrait person={activityDetails.person.player}/>:activityDetails.team?<TeamLogo team={activityDetails.team.code} size={40}/>:null}</span>
  </button>}
  {timeout&&<div className="court-timeout" role="status">
   {timeoutTeam&&<TeamLogo team={timeoutTeam} size={44}/>}<strong>TIEMPO MUERTO</strong>
   <span>{[timeoutName,action?.clock].filter(Boolean).join(' · ')}</span>
  </div>}
  </div>
  <VisualMarkupEditor targetRef={markupSurface} scope={game.id+':'+(frame?.throughId??'latest')} rows={[]} market="points" line={0} side="over" mode="court" visible={!perspective} caption={game.away+' '+game.awayScore+' – '+game.homeScore+' '+game.home+' · C'+game.period+' · '+game.clock} courtPlay={frame?.throughId} onStartEdit={()=>{setPerspective(false);const play=frame?.plays.find(p=>p.id===frame.throughId);if(play)onSelect?.(play);}}/>
  <figcaption className={styles.caption}>
   {action&&!timeout&&/foul|start of|enters the game/i.test(action.text)&&<strong>{/foul/i.test(action.text)?'Falta':/enters/i.test(action.text)?'Cambio de jugador':'Cambio de período'} · {action.clock}</strong>}
   <span aria-live="polite">
    {timeout?'Tiempo muerto':shot?<><strong>{outcome}{shot.made?' · +'+shot.value:''}</strong>{clock?' · '+clock:''}
     <span className={styles.location}>{coordinates?`Origen del tiro · ${coordinates}`:'Ubicación del tiro no publicada'}</span>
    </>:activity?<><strong>{outcome}</strong>{clock?' · '+clock:''}<span className={styles.location} title={coordinates??undefined}>{coordinates?'Ubicación de la jugada':'Ubicación no publicada'}</span></>:ended?'Partido finalizado':action?courtPlayLabel(action)+' · '+action.clock:'Esperando la próxima jugada.'}
   </span>
   {(shot||activity&&location)&&<button type="button" className={styles.replay} onClick={()=>setReplay(value=>value+1)}>{shot?'Repetir tiro':'Repetir jugada'}</button>}
  </figcaption>
 </figure>;
}
