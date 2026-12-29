'use client';
import {useState,type ReactNode} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Flame,TrendingUp,TrendingDown,Shield} from 'lucide-react';
import type {Player} from '../../lib/data';
import type {CalendarGame} from '../../lib/calendar-live';
import {homeStreaks,homeBaselineChanges,homeMatchups} from '../../lib/home-signals';
import {markets} from '../../lib/analytics';
import {positionLabels} from '../../lib/position-defense';
import Portrait from '../catalog-table-portrait';
import {fmt,gameDate} from './data';
import useDefenseFeed from './use-defense-feed';
import css from './home-signals.module.css';

function SignalPanel({title,icon,children,count,controls}:{title:string;icon:ReactNode;children:ReactNode[];count:number;controls?:ReactNode}){
 const [limit,setLimit]=useState(4);
 return <section className={css.panel} aria-label={title}><header><h3>{icon}{title}</h3>{controls}<span>{count}</span></header>{count?<ul>{children.slice(0,limit)}</ul>:<p className={css.empty}>Sin resultados con muestra suficiente.</p>}{count>4&&<div className={css.moreActions}>{limit<count&&<button className={css.more} type="button" onClick={()=>setLimit(limit+20)}>{'Ver más · '+Math.min(20,count-limit)}</button>}{limit>4&&<button className={css.more} type="button" onClick={()=>setLimit(4)}>Ver menos</button>}</div>}</section>;
}
function Person({player,children,value,tone='up',href}:{player:Player;children:ReactNode;value:ReactNode;tone?:string;href:string}){
 return <li><Link href={href}><Portrait id={player.id} name={player.name}/><span className={css.person}><strong>{player.name}</strong><small>{children}</small></span><b data-tone={tone}>{value}</b><ArrowUpRight className={css.arrow} size={14}/></Link></li>;
}
export default function HomeSignals({players,games,season,now}:{players:Player[];games:CalendarGame[];season?:number;now:number}){
 const [last,setLast]=useState<5|10>(5),[side,setSide]=useState<'over'|'under'>('over'),streaks=homeStreaks(players,side),up=homeBaselineChanges(players,last,'up'),down=homeBaselineChanges(players,last,'down');
 const scheduled=games.some(g=>g.status===1&&g.startsAt&&Date.parse(g.startsAt)>=now),defense=useDefenseFeed(season,'regular',scheduled&&players.length>0),matchups=homeMatchups(players,games,now,defense.total,defense.positions);
 const path=(id:string,market:string,last:number,extra:Record<string,string>={})=>'/mesa?'+new URLSearchParams({players:id,stat:market,last:String(last),...(season?{season:String(season)}:{}),...extra});
 const changeRows=(rows:typeof up)=>rows.map(row=><Person key={row.player.id} player={row.player} href={path(row.player.id,row.market,last)} tone={row.delta>0?'up':'down'} value={(row.delta>0?'+':'')+fmt(row.delta*100,0)+'%'}>{markets[row.market]} · {fmt(row.recent.average)} vs. {fmt(row.season.average)} temp.<span>L{last} · temporada {row.season.n} PJ</span></Person>);
 return <section className={css.section} aria-label="Señales del historial"><header className={css.heading}><div><span>PARA DESCUBRIR</span><h2>El momento de cada jugador</h2></div><div className={css.switch} role="group" aria-label="Muestra de cambios frente a temporada">{([5,10] as const).map(n=><button key={n} type="button" aria-pressed={last===n} onClick={()=>setLast(n)}>L{n}</button>)}</div></header><div className={css.grid}>
  <SignalPanel title="En racha" icon={<Flame size={18}/>} count={streaks.length} controls={<select aria-label="Dirección de rachas" value={side} onChange={event=>setSide(event.target.value as 'over'|'under')}><option value="over">Por encima</option><option value="under">Por debajo</option></select>}>{streaks.map(row=><Person key={row.player.id} player={row.player} href={path(row.player.id,row.market,0,{line:String(row.line),...(row.side==='under'?{side:'under'}:{})})} value={<>{row.count}<small>seguidos</small></>}>{row.side==='over'?'Más de':'Menos de'} {fmt(row.line)} · {markets[row.market]}<span>{row.through?'Hasta '+gameDate(row.through):'En el historial disponible'}</span></Person>)}</SignalPanel>
  <SignalPanel title="Cruces para revisar" icon={<Shield size={18}/>} count={matchups.length}>{matchups.map(row=><Person key={row.player.id} player={row.player} href={path(row.player.id,row.market,10,{line:String(row.stat.line)})} value={row.grade}>{markets[row.market]} · vs. {row.opponent}<span>{row.group?positionLabels[row.group]:'Equipo completo'} · {row.rank.rank}.º/{row.rank.teams} · {row.rank.games} PJ</span><span>{fmt((row.stat.rate??0)*100,0)}% sobre {fmt(row.stat.line)} · {row.stat.hits}/{row.stat.n} PJ</span></Person>)}</SignalPanel>
  <SignalPanel title="Por encima de lo habitual" icon={<TrendingUp size={18}/>} count={up.length}>{changeRows(up)}</SignalPanel>
  <SignalPanel title="Por debajo de lo habitual" icon={<TrendingDown size={18}/>} count={down.length}>{changeRows(down)}</SignalPanel>
 </div>{defense.busy&&<p className={css.status} role="status">Consultando cruces…</p>}{defense.failed&&<p className={css.status} role="status">Cobertura defensiva incompleta. <button type="button" onClick={defense.reload}>Reintentar</button></p>}<details className={css.method}><summary>Cómo se calculan</summary><p>Rachas: partidos consecutivos sobre o bajo la referencia actual; un empate corta la racha. Cambios: L{last} frente a la temporada completa, que incluye esos partidos; mínimo 10 PJ de temporada y diferencia del 15%. Cruces: próximo partido, al menos 6 PJ del jugador y 60% sobre su referencia; rival en el cuarto que más permite, con al menos 5 PJ y 10 equipos comparables. Se usa su grupo de posición cuando está disponible; en otro caso, el equipo completo. Las letras describen el ranking defensivo, no la probabilidad de acertar.</p></details></section>;
}
