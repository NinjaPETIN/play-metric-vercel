'use client';
import Link from 'next/link';
import {ArrowUpRight,Columns3,Pin} from 'lucide-react';
import type {Player} from '../../lib/data';
import type {CatalogStat} from '../../lib/catalog-summary';
import type {CalendarGame} from '../../lib/calendar-live';
import type {HomeMarket} from '../../lib/workspace-home';
import Portrait from '../catalog-table-portrait';
import TeamLogo from '../team-logo';
import {FollowButton} from '../watchlist-provider';
import {HomeSample,HomeUpcoming} from './home-card-context';
import HomeResultChart from './home-result-chart';
import HomeHitDetails from './home-hit-details';
import {fmt} from './data';
import ui from './home-dashboard.module.css';
const labels={points:'PTS',rebounds:'REB',assists:'AST'};
export default function HomePlayerCard({player:p,stat,market,season,game,now,pinned,pinFull,compared,compareFull,returned,suggestion,onPin,onCompare}:{player:Player;stat:CatalogStat;market:HomeMarket;season:number|undefined;game:CalendarGame|null;now:number;pinned:boolean;pinFull:boolean;compared:boolean;compareFull:boolean;returned:boolean;suggestion:boolean;onPin:()=>void;onCompare:()=>void}){
 return <article className={ui.pick} data-home-player={p.id} data-pinned={pinned||undefined} data-returned={returned||undefined} data-suggestion={suggestion||undefined}><div className={ui.cardBody}><span className={ui.person}><Portrait id={p.id} name={p.name}/><span><h3>{p.name}</h3><small><TeamLogo team={p.currentTeam??p.team} size={16}/>{p.currentTeam??p.team}<span>· {stat.n} PJ</span></small></span></span><HomeSample stat={stat}/><span className={ui.cardStats}><span className={ui.primaryMetric}><b>{fmt(stat.average)}</b><small>{labels[market]} / PJ</small></span>{(Object.keys(labels) as HomeMarket[]).filter(m=>m!==market).map(m=><span key={m}><b>{fmt(p.catalogStats?.[m]?.average)}</b><small>{labels[m]} / PJ</small></span>)}</span><HomeHitDetails stat={stat} name={p.name}/></div><HomeUpcoming game={game} team={p.currentTeam??p.team} now={now}/><HomeResultChart player={p} stat={stat} market={market} season={season}/><footer className={ui.cardFooter}><Link data-home-analysis data-primary-action className={ui.primaryAnalysis} href={'/mesa?players='+p.id+'&stat='+market+'&last=10'} aria-label={'Ver análisis de '+p.name}>Ver análisis <ArrowUpRight size={14}/></Link><span className={ui.cardActions}><button className={ui.pinCard} type="button" aria-label={(pinned?'Desfijar a ':'Fijar a ')+p.name} title={pinned?'Desfijar jugador':'Fijar jugador'} aria-pressed={pinned} disabled={pinFull&&!pinned} onClick={onPin}><Pin size={16}/></button><button className={ui.compareButton} type="button" aria-label={'Comparar a '+p.name} title={compared?'Quitar de la comparación':'Comparar jugador'} aria-pressed={compared} disabled={compareFull&&!compared} onClick={onCompare}><Columns3 size={17}/></button><FollowButton item={'nba:'+p.id} name={p.name}/></span></footer></article>;
}
