'use client';
import {useEffect,useState} from 'react';
import type {CatalogStat} from '../../lib/catalog-summary';
import type {Player} from '../../lib/data';
import {homeResultGames,homeChartScale,type HomeMarket} from '../../lib/workspace-home';
import {useChartSelection} from '../local-continuity';
import {fmt,researchRequest,useResearchIdentity,type ResearchFeed} from './data';
import ui from './home-dashboard.module.css';

export default function HomeResultChart({player,stat,market,season}:{player:Player;stat:CatalogStat;market:HomeMarket;season:number|undefined}){
 const identity=useResearchIdentity(),scope=identity.scope??'guest',key=scope+':'+player.id+':'+season;
 const [selected,select]=useChartSelection('home:'+key+':'+market),[active,setActive]=useState(false),[detail,setDetail]=useState<{key:string;player:Player|null}|null>(null);
 const values=stat.recent??[],index=selected!==null&&/^\d+$/.test(selected)&&Number(selected)<values.length?Number(selected):null,max=homeChartScale(values,stat.line)*1.15;
 useEffect(()=>{if(!active||!identity.name||!season)return;const controller=new AbortController();researchRequest<ResearchFeed>('/api/v1/players/'+player.id+'?format=compact&competition=regular&season='+season,undefined,controller.signal).then(feed=>{if(!controller.signal.aborted)setDetail({key,player:feed.players.find(p=>p.id===player.id)??null});}).catch(()=>{if(!controller.signal.aborted)setDetail({key,player:null});});return()=>controller.abort();},[active,identity.name,key,player.id,season]);
 const games=identity.name&&detail?.key===key&&detail.player?homeResultGames(detail.player,market,values):[],game=index===null?null:games[index],value=index===null?null:values[index],unit=market==='points'?'puntos':market==='rebounds'?'rebotes':'asistencias';
 function choose(i:number){select(String(i));setActive(true);}
 return <div className={ui.resultChart}>
  <div className={ui.interactiveBars} role="group" aria-label={'Últimos resultados de '+player.name}>{values.map((v,i)=><button type="button" key={i} tabIndex={i===(index??values.length-1)?0:-1} aria-label={'Partido '+(i+1)+': '+fmt(v)+' '+unit+(v!==null&&stat.line!==null?' · '+(v>stat.line?'Sobre':v<stat.line?'Bajo':'Igual a')+' la referencia':'')} aria-pressed={index===i} onPointerEnter={e=>{if(e.pointerType==='mouse')choose(i);}} onFocus={()=>choose(i)} onClick={()=>choose(i)} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const next=(i+(e.key==='ArrowRight'?1:-1)+values.length)%values.length;choose(next);e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();}if(e.key==='Escape'){select(null);e.currentTarget.blur();}}} style={{'--bar-height':v===null?'0%':Math.max(3,v/max*100)+'%'} as React.CSSProperties}><small>{fmt(v,0)}</small><i data-equal={v!==null&&stat.line!==null&&v===stat.line||undefined} data-hit={v!==null&&stat.line!==null&&v!==stat.line?v>stat.line:undefined}/></button>)}{stat.line!==null&&Number.isFinite(stat.line)&&<span className={ui.referenceLine} aria-hidden="true" style={{bottom:"calc((100% - 20px) * "+(stat.line/max)+")"}}/>}</div><div className={ui.chartLegend} aria-label="Leyenda del gráfico">{stat.line===null?<b>Sin referencia</b>:<><span data-kind="above">Sobre</span><span data-kind="equal">Igual</span><span data-kind="below">Bajo</span><b>Ref. {fmt(stat.line)}</b></>}</div>
  <div className={ui.chartReadout} aria-live="polite" aria-atomic="true">{index===null?<span>Últimos {values.length} partidos <span>· Más recientes →</span></span>:<><strong>{fmt(value)} {unit}</strong><span>{game?<>{new Date(game.date+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})} · {game.home?'vs.':'@'} {game.opponent} · {fmt(game.minutes)} min</>:<>Partido {index+1} de {values.length}</>}</span></>}</div>
 </div>;
}
