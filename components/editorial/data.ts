'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {loadCachedData,DataReadError} from '../../lib/client-data-cache';
import type {Player} from '../../lib/data';
import type {TeamGame} from '../../lib/nba-snapshot';
import type {PlanTier} from '../../lib/plan-catalog';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../../lib/catalog-summary';
import {useLiveScores} from '../../lib/use-live-scores';

export type ResearchFeed={source?:string;season:number;seasons:number[];players:Player[];teamGames:TeamGame[];lastGameDate:string|null;fetchedAt:string;dataStale?:boolean};
export const ResearchIdentity=createContext<{name:string|null;tier:PlanTier;scope?:string}>({name:null,tier:'free'});
export const useResearchIdentity=()=>useContext(ResearchIdentity);
export const fmt=(value:number|null|undefined,digits=1)=>value==null?'—':value.toLocaleString('es-AR',{maximumFractionDigits:digits});
export const gameDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short',timeZone:'UTC'});
export async function researchRequest<T>(url:string,body?:unknown,signal?:AbortSignal):Promise<T>{
 const response=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(25000)]):AbortSignal.timeout(25000)});
 const data=await response.json() as {error?:unknown};if(!response.ok)throw new DataReadError(response.status,typeof data.error==='string'?data.error:'No pudimos completar la consulta.');return data as T;
}
export function useResearchCatalog(last=5,market:import('../../lib/analytics').Market|'all'='all'){
 const [revision,setRevision]=useState(0),[result,setResult]=useState<{key:string;dataKey?:string;data:ResearchFeed|null;error:string}|null>(null),key=last+':'+market+':'+revision,sampleKey=last+':'+market;
 const reload=useCallback(()=>setRevision(n=>n+1),[]);useCompletedGameRefresh(reload);
 useEffect(()=>{let alive=true;loadCachedData<ResearchFeed>('/api/research/radar?last='+last+(market==='all'?'':'&market='+market),revision>0).then(data=>{if(alive)setResult({key,dataKey:sampleKey,data:{...data,players:data.players.map(player=>player.catalogStats?player:{...player,catalogStats:summarizeCatalogPlayer(player,{...defaultCatalogOptions,market,last})})},error:data.dataStale?'Mostrando la última actualización disponible.':''});}).catch(error=>{if(alive)setResult(old=>({key,dataKey:old?.dataKey,data:old?.data??null,error:error instanceof Error?error.message:'No pudimos cargar los jugadores.'}));});return()=>{alive=false;};},[key,last,market,revision,sampleKey]);
 useEffect(()=>{const refresh=()=>{if(document.visibilityState==='visible')setRevision(n=>n+1);};const timer=setInterval(refresh,120000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};},[]);
 return {data:result?.data??null,error:result?.error??'',busy:result?.key!==key,current:result?.dataKey===sampleKey,reload};
}
export function useResearchDirectory(enabled=true){
 const [retry,setRetry]=useState(0),[result,setResult]=useState<{data:{players:Pick<Player,'id'|'name'>[];seasons:number[]}|null;error:string}|null>(null);
 useEffect(()=>{if(!enabled)return;const c=new AbortController();researchRequest<{players:Pick<Player,'id'|'name'>[];seasons:number[]}>('/api/research/directory',undefined,c.signal).then(data=>{if(!c.signal.aborted)setResult({data,error:''});}).catch(error=>{if(!c.signal.aborted)setResult({data:null,error:error instanceof Error?error.message:'No pudimos cargar los jugadores.'});});return()=>c.abort();},[enabled,retry]);
 return {data:result?.data??null,error:result?.error??'',reload:()=>setRetry(n=>n+1)};
}
export function useResearchPlayers(ids:string[],season:number|null,competition='regular'){
 const key=JSON.stringify([ids,season,competition]),[retry,setRetry]=useState(0),[result,setResult]=useState<{key:string;scope:string;players:Player[];errors:{id:string;message:string;status:number}[];season:number|null;teamGames:TeamGame[];sourceAt:string|null;dataStale:boolean}|null>(null),requestKey=key+':'+retry;
 const reload=useCallback(()=>setRetry(n=>n+1),[]);useCompletedGameRefresh(reload);
 useEffect(()=>{const refresh=()=>{if(document.visibilityState==='visible')reload();};const timer=setInterval(refresh,120000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};},[reload]);
 useEffect(()=>{let alive=true;const [selected,chosenSeason,chosenCompetition]=JSON.parse(key) as [string[],number|null,string];if(!selected.length)return;
  void Promise.all(selected.map(async id=>{try{const data=await loadCachedData<ResearchFeed>('/api/v1/players/'+id+'?format=compact&competition='+chosenCompetition+(chosenSeason?'&season='+chosenSeason:''),retry>0),player=data.players.find(p=>p.id===id);if(!player)throw Error('No encontramos este jugador.');return {id,data,player};}catch(error){return {id,error:error instanceof Error?error.message:'No pudimos cargar el jugador.',status:error instanceof DataReadError?error.status:503};}})).then(rows=>{if(!alive)return;const success=rows.filter(row=>row.player!==undefined);setResult(previous=>({key:requestKey,scope:key,players:rows.flatMap(row=>row.player?[row.player]:row.status!==undefined&&(row.status>=500||row.status===408)&&previous?.scope===key?previous.players.filter(p=>p.id===row.id):[]),errors:rows.flatMap(row=>row.error?[{id:row.id,message:row.error,status:row.status??503}]:[]),sourceAt:success.length===rows.length?success.map(r=>r.data!.fetchedAt).filter(at=>Number.isFinite(Date.parse(at))).sort()[0]??null:previous?.scope===key?previous.sourceAt:null,dataStale:success.length!==rows.length||success.some(r=>r.data?.dataStale),season:success[0]?.data?.season??chosenSeason,teamGames:[...new Map([...(previous?.scope===key?previous.teamGames:[]),...success.flatMap(row=>row.data?.teamGames??[])].map(g=>[g.id,g])).values()]}));});
  return()=>{alive=false;};
 },[key,retry,requestKey]);
 const current=result?.scope===key?result:null;
 return {sourceAt:current?.sourceAt??null,dataStale:current?.dataStale??false,players:current?.players??[],teamGames:current?.teamGames??[],errors:current?.errors??[],season:current?.season??season,busy:ids.length>0&&current?.key!==requestKey,reload};
}
function useCompletedGameRefresh(refresh:()=>void){const {feed}=useLiveScores(),last=useRef<string|null>(null),fingerprint=feed?.games.filter(g=>g.state==='final').map(g=>[g.id,g.homeScore,g.awayScore].join(':')).sort().join('|')??null;useEffect(()=>{if(fingerprint===null)return;const changed=last.current!==null&&last.current!==fingerprint;last.current=fingerprint;if(!changed)return;let active=true;queueMicrotask(()=>{if(active)refresh();});return()=>{active=false;};},[fingerprint,refresh]);}
export function useResearchCompact(breakpoint=760){
 const query='(max-width: '+breakpoint+'px)',subscribe=useCallback((listener:()=>void)=>{const media=matchMedia(query);media.addEventListener('change',listener);return()=>media.removeEventListener('change',listener);},[query]);
 const snapshot=useCallback(()=>matchMedia(query).matches,[query]);
 return useSyncExternalStore(subscribe,snapshot,()=>false);
}
