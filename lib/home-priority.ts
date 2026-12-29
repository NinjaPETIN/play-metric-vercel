import type {Player} from './data';
import type {Market} from './analytics';
export type HomeWindow=5|10|20;
export function homeWindow(raw:string|null):HomeWindow{return raw==='5'?5:raw==='20'?20:10;}
export function activityWeight(player:Player,market:Market,asOf?:string|null){
 const stat=player.catalogStats?.[market],minutes=stat?.windows?.['10']?.minutesAverage??stat?.minutesAverage;
 const reference=asOf?Date.parse(asOf+'T12:00:00Z'):NaN,last=stat?.lastGameDate?Date.parse(stat.lastGameDate+'T12:00:00Z'):NaN,days=Number.isFinite(reference)&&Number.isFinite(last)?Math.max(0,(reference-last)/86400000):null;
 const recency=days===null?.4:days<=3?1:days<=7?.65:days<=14?.3:.08;
 return recency*(minutes==null?.4:Math.min(1,Math.max(.15,minutes/25)));
}
export function impactScore(player:Player,market:Market,difference:number,n:number,asOf?:string|null){
 const scale=market==='points'?5:market==='threes'?1:2;
 return Math.abs(difference)/scale*Math.min(1,n/10)*activityWeight(player,market,asOf);
}
