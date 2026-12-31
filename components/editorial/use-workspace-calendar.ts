'use client';
import {useEffect,useState} from 'react';
import type {Calendar} from '../../lib/nba-snapshot';
import {loadCachedData} from '../../lib/client-data-cache';
export default function useWorkspaceCalendar(){
 const [result,setResult]=useState<{data:Calendar|null;error:boolean;revision:number}|null>(null),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;loadCachedData<Calendar>('/api/nba/calendar',revision>0).then(data=>{if(active)setResult({data,error:false,revision});}).catch(()=>{if(active)setResult(old=>({data:old?.data??null,error:true,revision}));});return()=>{active=false;};},[revision]);
 useEffect(()=>{const refresh=()=>{if(!document.hidden)setRevision(n=>n+1);};const timer=setInterval(refresh,120000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};},[]);
 return {data:result?.data??null,error:result?.error??false,busy:result?.revision!==revision,reload:()=>setRevision(n=>n+1)};
}
