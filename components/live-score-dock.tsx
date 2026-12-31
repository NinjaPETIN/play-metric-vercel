'use client';
import {useEffect,useRef,useId,useSyncExternalStore} from 'react';
import Link from 'next/link';
import {ChevronDown,X} from 'lucide-react';
import {useLiveScores} from '../lib/use-live-scores';
import {orderScoreboardGames} from '../lib/scoreboard-order';
import TeamLogo from './team-logo';
import AnimatedScore from './animated-score';
import LiveGameNotice from './live-game-notice';
import {useStableOrder} from './use-stable-order';
import {useChartSelection} from './local-continuity';
const smallScreen='(max-width:760px)';
const subscribeScreen=(notify:()=>void)=>{const media=window.matchMedia(smallScreen);media.addEventListener('change',notify);return()=>media.removeEventListener('change',notify);};
const isSmallScreen=()=>window.matchMedia(smallScreen).matches;
export default function LiveScoreDock({currentId}:{currentId?:string}){
 const dock=useRef<HTMLElement>(null);
 const {feed,failed,now}=useLiveScores(),mobile=useSyncExternalStore(subscribeScreen,isSmallScreen,()=>false),[saved,save]=useChartSelection(mobile?'live-score-dock:mobile-v2':'live-score-dock'),[followed,follow]=useChartSelection('background-match'),gamesId=useId();
 const candidates=orderScoreboardGames(feed?.games??[]).filter(g=>g.nbaId!==currentId&&g.id!==currentId&&'espn-'+g.id!==currentId),stable=useStableOrder(candidates,JSON.stringify([currentId,candidates.map(g=>g.id).sort()]),g=>g.id),games=stable.rows;
 const defaultCollapsed=mobile,collapsed=saved===null?defaultCollapsed:saved==='collapsed';
 useEffect(()=>{const element=dock.current,app=element?.closest<HTMLElement>('.app');if(!element||!app)return;const pinned=element.querySelector<HTMLElement>('.dock-followed-game');const measure=()=>app.style.setProperty('--dock-space',!element.getClientRects().length?'0px':Math.ceil(Math.max(0,innerHeight-Math.min(element.getBoundingClientRect().top,pinned?.getBoundingClientRect().top??Infinity)))+'px');const observer=new ResizeObserver(measure);observer.observe(element);if(pinned)observer.observe(pinned);window.addEventListener('resize',measure);measure();return()=>{observer.disconnect();window.removeEventListener('resize',measure);app.style.removeProperty('--dock-space');};},[feed?.games.length,collapsed,followed,currentId]);
 const age=feed?.fetchedAt?now-Date.parse(feed.fetchedAt):Infinity;
 if(!feed?.games.length||age< -5000||age>=300000)return mobile?null:<LiveGameNotice feed={feed} failed={failed} now={now}/>;
 const stale=failed||feed.status!=='ready'||age>90000,following=games.find(g=>g.id===followed);
 const liveCount=games.filter(g=>g.state==='live').length,compactLabel='NBA · '+(stale?'Sin actualizar':liveCount?liveCount+' en vivo':games.every(g=>g.state==='final')?'Resultados':'Partidos de hoy')+(following?' · '+following.away+'–'+following.home:'');
 if(!games.length)return <LiveGameNotice feed={feed} failed={failed} now={now}/>;
 return <><nav ref={dock} className={'live-score-dock'+(collapsed?' is-collapsed':'')+(following?' has-followed-game':'')} aria-label="Partidos de la jornada">{!mobile&&<LiveGameNotice feed={feed} failed={failed} now={now}/>}{following&&(!mobile||!collapsed)&&<div className="dock-followed-game"><Link href={following.nbaId?'/partidos/'+following.nbaId+'?matchTab=live':'/?view=calendar'}><small>{stale?'Sin actualizar':following.state==='live'?'En vivo':following.state==='final'?'Final':'Próximo'}</small><strong>{following.away} {following.awayScore??'—'} – {following.homeScore??'—'} {following.home}</strong><span>Seguir partido ↗</span></Link><button type="button" aria-label="Dejar de seguir el partido" onClick={()=>follow(null)}><X size={16}/></button></div>}<button className="dock-toggle" onClick={()=>save(!collapsed===defaultCollapsed?null:collapsed?'expanded':'collapsed')} aria-expanded={!collapsed} aria-controls={gamesId} aria-label={(collapsed?'Mostrar partidos: ':'Ocultar partidos: ')+compactLabel} title={collapsed?'Mostrar partidos':'Ocultar partidos'}><ChevronDown size={20} aria-hidden="true"/><span className="dock-compact-label">{compactLabel}</span></button><div id={gamesId} className="dock-games" inert={collapsed} aria-hidden={collapsed}>{games.map(g=>{const body=<><span className="dock-phase">{g.state==='live'&&!stale&&<i className="dock-live-dot" aria-hidden="true"/>}{stale?'Marcador':g.state==='scheduled'?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'})+' ARG':g.state==='live'?'EN VIVO · '+g.detail:g.detail}</span><span><TeamLogo team={g.away} size={19}/><b>{g.away}</b><strong><AnimatedScore value={g.awayScore} enabled={!stale}/></strong></span><span><TeamLogo team={g.home} size={19}/><b>{g.home}</b><strong><AnimatedScore value={g.homeScore} enabled={!stale}/></strong></span></>;const cls=(g.nbaId===currentId?'selected ':'')+(g.state==='live'&&!stale?'is-live':'');return g.nbaId?<Link href={'/partidos/'+g.nbaId+'?matchTab=live'} key={g.id} className={cls} aria-current={g.nbaId===currentId?'page':undefined}>{body}</Link>:<div key={g.id} className={cls}>{body}</div>;})}</div></nav></>;
}

