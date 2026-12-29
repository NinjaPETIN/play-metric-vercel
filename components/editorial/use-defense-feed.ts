'use client';
import {useEffect,useState} from 'react';
import {loadCachedData} from '../../lib/client-data-cache';
import type {DefenseFeed} from '../../lib/home-signals';

export default function useDefenseFeed(season:number|undefined,competition='regular',enabled=true){
 const [revision,setRevision]=useState(0),[result,setResult]=useState<{key:string;total:DefenseFeed|null;positions:DefenseFeed|null;failed:boolean}|null>(null);
 const key=season+':'+competition+':'+revision;
 useEffect(()=>{
  if(!enabled||!season)return;
  let active=true;
  const base='/api/nba/team-defense?season='+season+'&competition='+competition;
  void Promise.allSettled([loadCachedData<DefenseFeed>(base,revision>0),loadCachedData<DefenseFeed>(base+'&period=game',revision>0)]).then(([total,positions])=>{
   if(active)setResult({key,total:total.status==='fulfilled'?total.value:null,positions:positions.status==='fulfilled'?positions.value:null,failed:total.status==='rejected'||positions.status==='rejected'});
  });
  return()=>{active=false;};
 },[key,season,competition,enabled,revision]);
 const current=result?.key===key?result:null;
 return {total:current?.total??null,positions:current?.positions??null,busy:enabled&&!!season&&!current,failed:current?.failed??false,reload:()=>setRevision(n=>n+1)};
}
