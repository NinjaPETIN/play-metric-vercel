'use client';
import {useEffect,useState} from 'react';
import {stableOrder} from '../lib/stable-order';
export function useStableOrder<T>(candidates:T[],scope:string,id:(row:T)=>string,universe=candidates){const signature=JSON.stringify(candidates.map(id)),[snapshot,setSnapshot]=useState<{scope:string;ids:string[]}|null>(null);useEffect(()=>{let active=true;queueMicrotask(()=>{if(active)setSnapshot(old=>old?.scope===scope&&old.ids.length?old:{scope,ids:JSON.parse(signature)});});return()=>{active=false;};},[scope,signature]);const result=stableOrder(candidates,snapshot?.scope===scope?snapshot.ids:null,id,universe);return {...result,apply:()=>setSnapshot({scope,ids:JSON.parse(signature)})};}
