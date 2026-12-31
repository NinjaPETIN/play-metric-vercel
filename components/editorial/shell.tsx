'use client';
import {useLayoutEffect} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {ArrowUpRight} from 'lucide-react';
import TeamLogo from '../team-logo';
import AnimatedScore from '../animated-score';
import {useLiveScores} from '../../lib/use-live-scores';
import {livePresentation} from '../../lib/live-presentation';
import {orderScoreboardGames} from '../../lib/scoreboard-order';
import type {PlanTier} from '../../lib/plan-catalog';
import {ResearchIdentity} from './data';
import ProductHeader from '../product-header';
import PlayerQuickViewProvider from '../player-quick-view';
import WorkspaceReturn from '../workspace-return';
import WorkspaceMobileNavigation from '../workspace-mobile-navigation';
import styles from './editorial.module.css';
import chrome from './workspace-chrome.module.css';
function ScoreTicker(){
 const {feed,failed,now}=useLiveScores(),age=feed?now-Date.parse(feed.fetchedAt??''):Infinity,available=feed&&age>=-5000&&age<300000,stale=failed||feed?.status!=='ready'||age>90000;
 const games=available?orderScoreboardGames(feed.games):[];
 return <section className={`${styles.ticker} ${chrome.scoreTicker}`} data-live={!stale&&games.some(g=>g.state==='live')} aria-label="Jornada NBA"><span className={styles.tickerLabel}>{!stale&&games.some(g=>g.state==='live')?'EN JUEGO':'JORNADA NBA'}</span><div tabIndex={0} aria-label="Deslizar marcadores" className={styles.tickerGames}>{games.map(g=><Link key={g.id} href={'/partidos/'+(g.nbaId??'espn-'+g.id)+'?matchTab=live'}><TeamLogo team={g.away} size={22}/><b>{g.away}</b><strong><AnimatedScore value={g.awayScore} enabled={!stale&&g.state==='live'}/> — <AnimatedScore value={g.homeScore} enabled={!stale&&g.state==='live'}/></strong><b>{g.home}</b><TeamLogo team={g.home} size={22}/><small data-state={livePresentation(g,{fresh:!stale,failed}).tone}>{g.state==='final'?'Final':stale?livePresentation(g,{fresh:false,failed}).label:g.state==='scheduled'?new Date(g.startsAt).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'})+' ARG':g.state==='live'&&/entretiempo/i.test(g.detail)?'Entretiempo':g.state==='live'?'En vivo · '+g.detail:g.detail}</small></Link>)}{!games.length&&<Link href="/jornada">{failed?'Consultar calendario':'Ver la jornada'}<ArrowUpRight size={14}/></Link>}</div></section>;
}

export default function EditorialShell({children,name,tier,accountScope='guest'}:{children:React.ReactNode;name:string|null;tier:PlanTier;accountScope?:string}){
 const path=usePathname();useLayoutEffect(()=>{document.body.dataset.design='editorial';return()=>{document.body.dataset.design='studio';};},[]);
 return <ResearchIdentity.Provider value={{name,tier,scope:accountScope}}><PlayerQuickViewProvider key={accountScope}><div className={styles.shell+' '+chrome.frame} data-product-workspace><a className={styles.skip} href="#research-content">Saltar al contenido</a><ProductHeader path={path} name={name} tier={tier} accountScope={accountScope} chat/>{!['/jornada','/inicio'].includes(path)&&<ScoreTicker/>}<main key={path} className={styles.main+' '+chrome.body} id="research-content">{children}</main><WorkspaceReturn scope={accountScope} path={path}/><footer className={styles.footer+' '+chrome.pageFooter}><span>STATLANE / NBA</span><div><Link href="/privacidad">Privacidad</Link><Link href="/terminos">Términos</Link><Link href="/ayuda">Ayuda</Link><Link href="/partners">Afiliados</Link></div></footer><WorkspaceMobileNavigation path={path} chatAvailable/></div></PlayerQuickViewProvider></ResearchIdentity.Provider>;
}
