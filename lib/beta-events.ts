import {metricsAllowed} from './privacy-preferences';
export const betaEvents=['visit','profile_open','signup_click','favorite_saved','share_download','link_copied'] as const;
export type BetaEvent=typeof betaEvents[number];
export function trackBeta(name:BetaEvent,playerId?:string){if(typeof window==='undefined')return;try{if(!metricsAllowed())return;let visitor=localStorage.getItem('pm:metrics:visitor');if(!visitor){visitor=crypto.randomUUID();localStorage.setItem('pm:metrics:visitor',visitor);}void fetch('/api/beta/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,visitor,consent:true,...(name==='profile_open'&&playerId?{playerId}:{})}),keepalive:true}).catch(()=>{});}catch{}}
