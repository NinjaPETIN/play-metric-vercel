import {type Game,type Market,value} from './analytics';
import type {Player} from './data';
import type {CatalogStat} from './catalog-summary';
export type CatalogRow={p:Player;m:Market;a?:CatalogStat};
export type CatalogOrder='name'|'average'|'line'|'rate'|'games';
export function orderCatalogRows(rows:CatalogRow[],field:CatalogOrder,direction:'asc'|'desc'){
 return [...rows].sort((a,b)=>{if(field==='name')return (direction==='asc'?1:-1)*a.p.name.localeCompare(b.p.name,'es');const metric=(row:CatalogRow)=>field==='games'?row.a?.n:row.a?.[field];const x=metric(a),y=metric(b);if(x==null||y==null)return x==null?(y==null?a.p.name.localeCompare(b.p.name,'es'):1):-1;return (x-y)*(direction==='asc'?1:-1)||a.p.name.localeCompare(b.p.name,'es')||a.m.localeCompare(b.m);});
}
export function comparisonIds(raw:string|null,limit=3){return [...new Set((raw??'').split(',').filter(id=>/^\d{1,10}$/.test(id)))].slice(0,limit===6?6:3);}
export function toggleComparison(ids:string[],id:string,limit=3){const current=comparisonIds(ids.join(','),limit);return current.includes(id)?current.filter(value=>value!==id):current.length<(limit===6?6:3)&&/^\d{1,10}$/.test(id)?[...current,id]:current;}
export function historyChartRows(games:Game[],market:Market){return games.filter(g=>g.played&&g.minutes>0&&value(g,market)!==null&&Number.isFinite(value(g,market))).slice().sort((a,b)=>a.date.localeCompare(b.date)||(a.gameId??'').localeCompare(b.gameId??''));}
export function chartSpan(rows:Game[],start:number|null,end:number|null){return start===null||end===null||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=rows.length||end>=rows.length?[]:rows.slice(Math.min(start,end),Math.max(start,end)+1);}
