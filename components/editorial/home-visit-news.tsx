'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Clock3} from 'lucide-react';
import {loadCachedData} from '../../lib/client-data-cache';
import {createHomeVisit,homeVisitChanges,parseHomeVisit,type HomeVisit} from '../../lib/home-visit';
import type {Player} from '../../lib/data';
import type {DeskSummary} from '../../lib/research-store';
import type {PlayerInjury} from '../../lib/player-injuries';
import {useContinuityScope} from '../local-continuity';
import {useResearchIdentity} from './data';
import useHomeMemory from './use-home-memory';
import ui from './home-dashboard.module.css';
type Injuries={players:PlayerInjury[];fetchedAt:string;dataStale?:boolean};
export default function HomeVisitNews({players,rows,tracked,season,now,loaded}:{players:Player[];rows:DeskSummary[];tracked:string[];season:number|undefined;now:number;loaded:boolean}){
 const scope=useContinuityScope(),identity=useResearchIdentity(),[raw,store]=useHomeMemory('last-visit',30000),[injuryResult,setInjuries]=useState<{scope:string;data:Injuries|null}|null>(null),[baseline,setBaseline]=useState<{scope:string;value:HomeVisit|null}|null>(null),latest=useRef<{scope:string;value:HomeVisit}|null>(null);
 useEffect(()=>{if(!identity.name)return;let alive=true;loadCachedData<Injuries>('/api/nba/injuries',true).then(data=>{if(alive)setInjuries({scope,data});}).catch(()=>{if(alive)setInjuries({scope,data:null});});return()=>{alive=false;};},[scope,identity.name]);
 const injury=injuryResult?.scope===scope?injuryResult:null,ready=!!identity.name&&loaded&&!!season&&now>0&&injury!==null,fresh=injury?.data&&!injury.data.dataStale&&now-Date.parse(injury.data.fetchedAt)<6*3600000&&now-Date.parse(injury.data.fetchedAt)>=-300000,snapshot=createHomeVisit(players,rows,tracked,fresh?injury!.data!.players:[],season??0,now);
 if(ready&&baseline?.scope!==scope)setBaseline({scope,value:parseHomeVisit(raw,now)});
 useEffect(()=>{if(ready)latest.current={scope,value:snapshot};},[scope,ready,snapshot]);
 useEffect(()=>{if(!ready)return;const save=()=>{if(latest.current?.scope===scope)store(JSON.stringify(latest.current.value));};window.addEventListener('pagehide',save);return()=>{save();window.removeEventListener('pagehide',save);};},[scope,ready,store]);
 const previous=baseline?.scope===scope?baseline.value:null,updates=ready?homeVisitChanges(previous,snapshot,players,rows):[];
 return updates.length?<details className={ui.visitNews}><summary><Clock3 size={15}/><strong>Desde tu última visita</strong><span>{updates.length} {updates.length===1?'novedad':'novedades'}</span></summary><div><small>Desde el {new Date(previous!.at).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} ARG</small><ul>{updates.map(update=><li key={update.id}><Link href={update.href}><span><strong>{update.name}</strong><small>{update.detail}</small></span><ArrowUpRight size={15}/></Link></li>)}</ul></div></details>:null;
}
