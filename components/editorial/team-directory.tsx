'use client';
import Link from 'next/link';
import {ArrowUpRight,Search,RefreshCw} from 'lucide-react';
import type {Player} from '../../lib/data';
import {teamNames} from '../../lib/team-overview';
import {normalizePlayerQuery} from '../../lib/player-browser';
import TeamLogo from '../team-logo';
import {FollowButton} from '../watchlist-provider';
import ResearchPlaceholder from './research-placeholder';
import ui from './team-directory.module.css';
export function DirectoryTabs({teams,onChange}:{teams:boolean;onChange:(value:boolean)=>void}){return <div className={ui.tabs} role="group" aria-label="Jugadores y equipos"><button aria-pressed={!teams} onClick={()=>onChange(false)}>Jugadores</button><button aria-pressed={teams} onClick={()=>onChange(true)}>Equipos</button></div>;}
export default function TeamDirectory({players,query,onQuery,busy,error,onRetry}:{players:Player[];query:string;onQuery:(value:string)=>void;busy:boolean;error:string;onRetry:()=>void}){
 const rows=Object.entries(teamNames).filter(([code,name])=>normalizePlayerQuery(code+' '+name).includes(normalizePlayerQuery(query)));
 return <section aria-label="Equipos NBA"><label className={ui.search}><Search size={17}/><input aria-label="Buscar equipo" placeholder="Nombre o abreviatura del equipo" value={query} onChange={e=>onQuery(e.target.value)}/></label>{error&&<div className={ui.error} role="alert"><span>{error}</span><button onClick={onRetry}><RefreshCw size={15}/>Reintentar</button></div>}{busy&&!players.length?<ResearchPlaceholder kind="list" label="Cargando equipos…"/>:<div className={ui.grid}>{rows.map(([code,name])=>{const count=players.filter(p=>(p.currentTeam??p.team)===code).length;return <article key={code}><Link href={'/equipos/'+code}><TeamLogo team={code} size={45}/><span><strong>{name}</strong><small>{code}{count?' · '+count+' jugadores disponibles':''}</small></span><ArrowUpRight size={16}/></Link><FollowButton kind="teams" item={code} name={name}/></article>})}</div>}{!rows.length&&<p className={ui.empty}>No encontramos equipos con ese nombre.</p>}</section>;
}
