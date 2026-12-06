import {value,type Game,type Market} from './analytics';

export function resultInfluence(games:Game[],market:Market){
 const rows=games.flatMap(game=>{const result=value(game,market);return game.played&&game.minutes>0&&result!==null&&Number.isFinite(result)?[{game,result}]:[];});
 const n=rows.length,sum=rows.reduce((total,row)=>total+row.result,0),average=n?sum/n:null;
 const sorted=rows.map(row=>row.result).sort((a,b)=>a-b);
 const median=n?(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2:null;
 const influences=n>1?rows.map(row=>({...row,without:(sum-row.result)/(n-1),change:(sum-row.result)/(n-1)-average!})).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)||b.game.date.localeCompare(a.game.date)):[];
 return {n,average,median,drivers:influences.slice(0,2)};
}
