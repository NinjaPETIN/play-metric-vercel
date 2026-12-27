'use client';
import {useCallback,useEffect,useState} from 'react';
import type {DeskSummary} from '../../lib/research-store';
import {researchRequest,useResearchIdentity} from './data';
export const savedAnalysisEvent='statlane:analysis-saved';
export default function useSavedAnalyses(){
 const identity=useResearchIdentity(),scope=identity.scope??identity.name??'guest';
 const [revision,setRevision]=useState(0),[result,setResult]=useState<{scope:string;revision:number;rows:DeskSummary[];error:string}|null>(null);
 const reload=useCallback(()=>setRevision(n=>n+1),[]);
 useEffect(()=>{if(!identity.name)return;const controller=new AbortController();researchRequest<{desks:DeskSummary[]}>('/api/research/mesa',undefined,controller.signal).then(data=>{if(!controller.signal.aborted)setResult({scope,revision,rows:data.desks,error:''});}).catch(error=>{if(!controller.signal.aborted)setResult({scope,revision,rows:[],error:error instanceof Error?error.message:'No pudimos cargar tus análisis.'});});return()=>controller.abort();},[identity.name,scope,revision]);
 useEffect(()=>{window.addEventListener(savedAnalysisEvent,reload);return()=>window.removeEventListener(savedAnalysisEvent,reload);},[reload]);
 const current=identity.name&&result?.scope===scope?result:null;
 return {rows:current?.rows??[],error:current?.error??'',busy:!!identity.name&&current?.revision!==revision,reload};
}
