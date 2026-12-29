import {summarizeGames,value,type Market} from './analytics';
import type {Player} from './data';
export const overviewMarkets=['points','rebounds','assists','threes'] as const;
export type CatalogWindow={n:number;rate:number|null;average:number|null;minutesAverage?:number|null};
export type CatalogComparison={recentN:number;previousN:number;averageDelta:number;minutesDelta:number;recentMinutes:number;previousMinutes:number;from:string|null;through:string|null};
export type CatalogStat={n:number;average:number|null;rate:number|null;hits:number|null;pushes:number|null;line:number|null;streak?:{count:number;side:'over'|'under'}|null;minutesAverage?:number|null;lastGameDate?:string|null;period?:{from:string;through:string}|null;comparison?:CatalogComparison|null;windows?:Record<string,CatalogWindow>;recent?:Array<number|null>;rival?:{opponent:string;n:number;rate:number|null;average:number|null}|null};
export type CatalogOptions={market:Market|'all';last:number;venue:string;opponent:string;minutes:number;side:'over'|'under'};
export const defaultCatalogOptions:CatalogOptions={market:'points',last:10,venue:'all',opponent:'all',minutes:0,side:'over'};
export function catalogHistory(p:Player,options:CatalogOptions){return p.games.filter(g=>g.played&&g.minutes>0&&(options.venue==='all'||g.home===(options.venue==='home'))&&(options.opponent==='all'||g.opponent===options.opponent)&&g.minutes>=options.minutes).sort((a,b)=>String(b.date??'').localeCompare(String(a.date??'')));}
export function summarizeCatalogPlayer(p:Player,options=defaultCatalogOptions):Partial<Record<Market,CatalogStat>>{
 const history=catalogHistory(p,options);
 const games=options.last?history.slice(0,options.last):history;
 const previous=options.last?history.slice(options.last,options.last*2):[];
 const opponent=options.opponent==='all'?history[0]?.opponent:options.opponent;
 const rivalGames=opponent?history.filter(g=>g.opponent===opponent).slice(0,options.last||undefined):null;
 const meanMinutes=(sample:typeof games)=>sample.reduce((sum,game)=>sum+game.minutes,0)/sample.length;
 const recentMinutes=games.length?meanMinutes(games):null;
 const previousMinutes=previous.length?meanMinutes(previous):null;
 return Object.fromEntries((options.market==='all'?overviewMarkets:[options.market]).map(m=>{
  const line=Number.isFinite(p.lines?.[m])?p.lines[m]:null,a=summarizeGames(games,m,line??0,options.side);
  const windows=Object.fromEntries([5,10,20,0].map(size=>{const w=size===options.last?a:summarizeGames(size?history.slice(0,size):history,m,line??0,options.side);const sample=size?history.slice(0,size):history;return [size||'season',{n:w.n,average:w.average,rate:line===null?null:w.rate,minutesAverage:sample.length?meanMinutes(sample):null}];}));
  // Public preview: bounded values for this statistic only, without dates or full game records.
  const recent=games.slice(0,30).map(g=>value(g,m)).reverse();
  const first=history[0]?value(history[0],m):null;
  let streak:CatalogStat['streak']=null;
  if(line!==null&&first!==null&&first!==line){
   const side=first>line?'over':'under';let count=0;
   for(const game of history){const n=value(game,m);if(n===null||!Number.isFinite(n)||(side==='over'?n<=line:n>=line))break;count++;}
   if(count)streak={count,side};
  }

  const against=rivalGames?summarizeGames(rivalGames,m,line??0,options.side):null;
  const rival=against&&opponent?{opponent,n:against.n,rate:line===null?null:against.rate,average:against.average}:null;
  const previousAnalysis=summarizeGames(previous,m,line??0,options.side);
  // Compare disjoint windows under identical filters; never infer the cause of a change.
  const comparison=options.last&&a.n===options.last&&previousAnalysis.n===options.last&&a.average!==null&&previousAnalysis.average!==null&&recentMinutes!==null&&previousMinutes!==null?{recentN:a.n,previousN:previousAnalysis.n,averageDelta:a.average-previousAnalysis.average,minutesDelta:recentMinutes-previousMinutes,recentMinutes,previousMinutes,from:games[games.length-1]?.date??null,through:games[0]?.date??null}:null;
  const measured=games.filter(g=>value(g,m)!==null),period=measured.length?{from:measured[measured.length-1].date,through:measured[0].date}:null;
  return [m,{n:a.n,average:a.average,rate:line===null?null:a.rate,hits:line===null?null:a.hits,pushes:line===null?null:a.pushes,line,streak,minutesAverage:recentMinutes,lastGameDate:history[0]?.date??null,period,comparison,windows,recent,rival}];
 }));
}
export function catalogStat(p:Player,market:Market,last:number,side:'over'|'under',filter:(p:Player)=>Player['games'],line:(p:Player,m:Market)=>number):CatalogStat{
 if(p.catalogStats)return p.catalogStats[market]??{n:0,average:null,rate:null,hits:null,pushes:null,line:null};
 return summarizeCatalogPlayer({...p,games:filter(p),lines:{...p.lines,[market]:line(p,market)}},{...defaultCatalogOptions,market,last,side})[market]!;
}
export function catalogRows(players:Player[],market:Market|'all',settings:{sort:string;minGames:number;minRate:number;minLine:number;maxLine:number}){
 const m=market==='all'?'points':market;
 return players.flatMap(p=>{const a=p.catalogStats?.[m];return a&&a.n>=settings.minGames&&(market==='all'||(a.rate??0)>=settings.minRate/100&&(a.line??0)>=settings.minLine&&(a.line??0)<=settings.maxLine)?[{p,m,a}]:[];}).sort((a,b)=>settings.sort==='name'?a.p.name.localeCompare(b.p.name,'es'):settings.sort==='average'||market==='all'?(b.a.average??-1)-(a.a.average??-1)||a.p.name.localeCompare(b.p.name,'es'):(b.a.rate??-1)-(a.a.rate??-1)||b.a.n-a.a.n||a.p.name.localeCompare(b.p.name,'es'));
}
