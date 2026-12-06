import {analyze,value,type Game,type Market} from './analytics';
import {selectionFingerprint} from './experience-continuity';
export type SharedSnapshot={v:1;at:string;scope:string;n:number;hits:number;average:number|null;median:number|null;reference:'automatic'|'custom'|'market'};
export function sharedScope(player:string,games:Game[],market:Market,line:number,side:string){return selectionFingerprint(JSON.stringify([player,market,line,side,games.filter(g=>g.played&&g.minutes>0&&value(g,market)!==null).map(g=>g.gameId??g.date).sort()]));}
export function captureSharedAnalysis(player:string,games:Game[],market:Market,line:number,side:'over'|'under',reference:SharedSnapshot['reference'],now=Date.now()):SharedSnapshot{
 const {n,hits,average,median}=analyze(games,market,line,side);return {v:1,at:new Date(now).toISOString(),scope:sharedScope(player,games,market,line,side),n,hits,average,median,reference};
}
export function readSharedAnalysis(raw:string|null,now=Date.now()):SharedSnapshot|null{
 if(!raw||raw.length>900)return null;
 try{const d=JSON.parse(raw);if(!d||d.v!==1||typeof d.at!=='string'||!Number.isFinite(Date.parse(d.at))||Date.parse(d.at)>now+60_000||typeof d.scope!=='string'||!/^\w+:\w+$/.test(d.scope)||d.scope.length>40||!Number.isInteger(d.n)||d.n<0||d.n>5000||!Number.isInteger(d.hits)||d.hits<0||d.hits>d.n||!['automatic','custom','market'].includes(d.reference)||[d.average,d.median].some(n=>d.n===0?n!==null:typeof n!=='number'||!Number.isFinite(n)||n<0||n>1000))return null;return {v:1,at:d.at,scope:d.scope,n:d.n,hits:d.hits,average:d.average,median:d.median,reference:d.reference};}catch{return null;}
}
