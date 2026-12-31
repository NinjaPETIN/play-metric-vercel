'use client';
import {useEffect,useState} from 'react';
import {loadCachedData} from '../lib/client-data-cache';
import {forecastReadingSignature} from '../lib/forecast-experience';
import type {ForecastResponse} from '../lib/match-forecast';
export function useForecastReading(id:string){
 const [revision,setRevision]=useState(0),[result,setResult]=useState<{id:string;data:ForecastResponse|null;pending:ForecastResponse|null;failed:boolean}|null>(null);
 useEffect(()=>{let active=true,busy=false,first=true;
  const load=async(manual=false)=>{if(busy||document.hidden)return;busy=true;try{const force=manual||!first;first=false;const data=await loadCachedData<ForecastResponse>('/api/nba/forecast/'+id,force);if(active)setResult(previous=>{
   if(manual||previous?.id!==id||!previous.data)return {id,data,pending:null,failed:false};
   if(forecastReadingSignature(previous.data)===forecastReadingSignature(data))return {...previous,pending:null,failed:false};
   return {...previous,pending:data,failed:false};
  });}catch{if(active)setResult(previous=>previous?.id===id?{...previous,failed:true}:{id,data:null,pending:null,failed:true});}finally{busy=false;}};
  void load(revision>0);const timer=setInterval(()=>void load(),60000),visible=()=>void load();document.addEventListener('visibilitychange',visible);
  return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[id,revision]);
 return {data:result?.id===id?result.data:null,pending:result?.id===id?result.pending:null,failed:result?.id===id&&result.failed,retry:()=>setRevision(n=>n+1),apply:()=>setResult(previous=>previous?.pending?{...previous,data:previous.pending,pending:null}:previous)};
}
