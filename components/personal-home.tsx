'use client';
import Link from 'next/link';
import type {ReactNode} from 'react';
import {ArrowUpRight,CalendarDays,Newspaper,Star,TrendingUp} from 'lucide-react';
import type {Player} from '../lib/data';
import type {Market} from '../lib/analytics';
import {homeBlocks} from '../lib/presentation';
import {usePresentation,PresentationSettings} from './presentation-preferences';
import ArenaHome from './arena-home';
import FollowedPlayers from './followed-players';
import FavoritesToday from './favorites-today';
import NewsPanel from './news-panel';
import Portrait from './match-player-portrait';
const icons={schedule:CalendarDays,favorites:Star,trends:TrendingUp,news:Newspaper};
export default function PersonalHome({players,favorites,authenticated,loading,onOpen}:{players:Player[];favorites:string[];authenticated:boolean;loading:boolean;onOpen:(p:Player,m:Market)=>void}){
 const {preferences}=usePresentation();
 const trends=players.filter(p=>p.catalogStats?.points?.average!=null).sort((a,b)=>b.catalogStats!.points!.average!-a.catalogStats!.points!.average!).slice(0,3);
 const blocks:Record<keyof typeof homeBlocks,ReactNode>={schedule:<ArenaHome scheduleOnly/>,favorites:<><FollowedPlayers catalog={players}/>{authenticated&&<FavoritesToday players={players} favorites={favorites} onOpen={onOpen}/>}<Link className="home-follow-link" href={authenticated?'/?view=favorites':'/login?return_to=%2F%3Fview%3Dfavorites'}><Star size={22}/><span><strong>{favorites.length?`${favorites.length} estadísticas en tu seguimiento`:'Tu próxima consulta, más cerca.'}</strong><small>{authenticated?'Abrí tu jornada y retomá tus jugadores.':'Ingresá para reunir tus jugadores favoritos.'}</small></span><ArrowUpRight size={18}/></Link></>,trends:<div className="home-trends">{trends.map(p=><button key={p.id} onClick={()=>onOpen(p,'points')}><Portrait person={p}/><span><strong>{p.name}</strong><small>{p.currentTeam??p.team} · Puntos / partido</small></span><b>{p.catalogStats!.points!.average!.toLocaleString('es-AR',{maximumFractionDigits:1})}<small>{p.catalogStats!.points!.n} PJ</small></b><ArrowUpRight size={16}/></button>)}{!trends.length&&<p role="status">{loading?'Preparando tendencias…':'No hay una muestra disponible para esta selección.'}</p>}</div>,news:<NewsPanel/>};
 return <section className="personal-home" aria-label="Tu inicio personalizado"><header className="personal-home-heading"><div><span className="eyebrow">TU CENTRO NBA</span><h2>Todo empieza con una buena lectura.</h2></div><PresentationSettings/></header><div className="home-blocks">{preferences.order.filter(key=>!preferences.hidden.includes(key)).map(key=>{const Icon=icons[key];return <section className={'home-block home-block-'+key} key={key} aria-label={homeBlocks[key]}><header><span><Icon size={17}/>{homeBlocks[key]}</span><small>{String(preferences.order.indexOf(key)+1).padStart(2,'0')}</small></header>{blocks[key]}</section>;})}</div>{preferences.hidden.length===4&&<p className="home-custom-empty">Tu inicio está despejado. Podés recuperar los bloques desde Personalizar vista.</p>}</section>;
}
