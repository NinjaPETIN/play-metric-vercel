import {value,type Game,type Market} from './analytics';
import {gameKey} from './analysis-selection';
export type SamplePairMode='venue'|'period'|'teammate';
export type SamplePairOptions={mode:SamplePairMode;limit:number;market:Market;venue:string;opponent:string;minutes:number;excluded:string[];pinned:string[];equal:boolean;currentTeammate?:string[];withIds?:string[];withoutIds?:string[]};
export function samplePair(games:Game[],options:SamplePairOptions){
 const o=options,pinned=new Set(o.pinned),excluded=new Set(o.excluded),current=o.currentTeammate?new Set(o.currentTeammate):null;
 const eligible=games.filter(g=>g.played&&g.minutes>0&&g.minutes>=o.minutes&&(o.opponent==='all'||g.opponent===o.opponent)&&(!pinned.size||pinned.has(gameKey(g)))&&(o.mode==='venue'||o.venue==='all'||g.home===(o.venue==='home'))&&(o.mode==='teammate'||!current||current.has(gameKey(g)))).sort((a,b)=>b.date.localeCompare(a.date)||gameKey(b).localeCompare(gameKey(a)));
 const take=(rows:Game[])=>o.limit?rows.slice(0,o.limit):rows;
 let pair:Game[][];
 if(o.mode==='venue')pair=[take(eligible.filter(g=>g.home)),take(eligible.filter(g=>!g.home))];
 else if(o.mode==='teammate'){const withIds=new Set(o.withIds),withoutIds=new Set(o.withoutIds);pair=[take(eligible.filter(g=>withIds.has(gameKey(g)))),take(eligible.filter(g=>withoutIds.has(gameKey(g))))];}
 else {const size=o.limit||Math.ceil(eligible.length/2);pair=[eligible.slice(0,size),eligible.slice(size,size*2)];}
 pair=pair.map(rows=>rows.filter(g=>!excluded.has(gameKey(g))&&value(g,o.market)!==null));
 if(o.equal){const n=Math.min(...pair.map(rows=>rows.length));pair=pair.map(rows=>rows.slice(0,n));}
 return pair;
}
