'use client';
import {useEffect,useEffectEvent} from 'react';
import {recentResearch} from '../../lib/recent-research';
import {useContinuityScope,useLocalDraft} from '../local-continuity';
export function useRecentResearch(){const [raw]=useLocalDraft('recent-research',12000);return recentResearch(raw);}
export function useRecordResearch(path:string,name:string|null,enabled:boolean){
 const scope=useContinuityScope(),[,setRaw]=useLocalDraft('recent-research',12000),record=useEffectEvent(()=>{if(name)setRaw(JSON.stringify({path,name,at:Date.now()}));});
 useEffect(()=>{if(!enabled||!name)return;const timer=setTimeout(()=>record(),600);return()=>clearTimeout(timer);},[scope,path,name,enabled]);
}
