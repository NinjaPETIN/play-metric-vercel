'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useCallback,useEffect,useSyncExternalStore} from 'react';
import {useContinuityScope} from './local-continuity';
import {analysisTabPath,readAnalysisTabs,rememberAnalysisTab} from '../lib/analysis-tabs';
import {playerPath} from '../lib/player-path';
import {markets,type Market} from '../lib/analytics';
export default function AnalysisTabs({current,revision}:{current?:{id:string;name:string;market:Market;season:number};revision:string}){
 const scope=useContinuityScope(),key='statlane:analysis-tabs:v1:'+scope,router=useRouter();
 const get=useCallback(()=>{try{return sessionStorage.getItem(key);}catch{return null;}},[key]);
 const subscribe=useCallback((notify:()=>void)=>{const listener=()=>notify();window.addEventListener('statlane:analysis-tabs',listener);window.addEventListener('storage',listener);return()=>{window.removeEventListener('statlane:analysis-tabs',listener);window.removeEventListener('storage',listener);};},[]);
 const raw=useSyncExternalStore(subscribe,get,()=>null),tabs=readAnalysisTabs(raw);
 const id=current?.id,name=current?.name,market=current?.market,season=current?.season;
 useEffect(()=>{if(!id||!name||!market||!season)return;let active=true;queueMicrotask(()=>{if(!active)return;try{const url=new URL(location.href);if(url.pathname!==playerPath({id,name})&&url.pathname!=='/jugadores/'+id)return;url.searchParams.set('stat',market);url.searchParams.set('season',String(season));const path=analysisTabPath(url.pathname+url.search);if(!path)return;const saved=readAnalysisTabs(sessionStorage.getItem(key)),previous=saved.find(tab=>tab.id===id);if(previous?.path===path&&previous.name===name)return;sessionStorage.setItem(key,JSON.stringify(rememberAnalysisTab(saved,{id,name,market,path,at:Date.now()})));window.dispatchEvent(new Event('statlane:analysis-tabs'));}catch{}});return()=>{active=false;};},[id,name,market,season,key,revision]);
 function close(tabId:string){const remaining=tabs.filter(tab=>tab.id!==tabId);try{sessionStorage.setItem(key,JSON.stringify(remaining));window.dispatchEvent(new Event('statlane:analysis-tabs'));}catch{}if(tabId===id)router.push(remaining.at(-1)?.path??'/?view=markets');}
 if(!tabs.length)return null;
 return <nav className="analysis-tabs" aria-label="Análisis abiertos"><span>Análisis abiertos</span><div>{tabs.map(tab=><div className={tab.id===id?'is-active':''} key={tab.id}><Link prefetch={false} href={tab.path} aria-current={tab.id===id?'page':undefined} title={tab.name+' · '+markets[tab.market]}><strong>{tab.name}</strong><small>{markets[tab.market]}</small></Link><button type="button" aria-label={'Cerrar análisis de '+tab.name} onClick={()=>close(tab.id)}>×</button></div>)}</div></nav>;
}
