import {value,type Game,type Market} from './analytics';
export function comparisonCoverage(samples:Game[][],market:Market){
 const rows=samples.map(sample=>sample.filter(g=>g.played&&g.minutes>0&&value(g,market)!==null));
 const ranges=rows.map(sample=>{const dates=sample.map(g=>g.date).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).sort();return {count:sample.length,from:dates[0]??null,to:dates.at(-1)??null};});
 const complete=ranges.length>1&&ranges.every(r=>r.from&&r.to),from=complete?ranges.map(r=>r.from!).sort().at(-1)!:null,to=complete?ranges.map(r=>r.to!).sort()[0]:null;
 return {ranges,overlap:from&&to&&from<=to?{from,to}:null,different:ranges.length>1&&ranges.some(r=>r.count!==ranges[0].count||r.from!==ranges[0].from||r.to!==ranges[0].to)};
}
export function alignComparisonPeriod(samples:Game[][],market:Market){const {overlap}=comparisonCoverage(samples,market);return overlap?samples.map(sample=>sample.filter(g=>g.date>=overlap.from&&g.date<=overlap.to)):samples.map(()=>[]);}
export function equalizeComparisonCount(samples:Game[][],market:Market){const valid=samples.map(sample=>sample.filter(g=>g.played&&g.minutes>0&&value(g,market)!==null).sort((a,b)=>b.date.localeCompare(a.date))),count=valid.length?Math.min(...valid.map(s=>s.length)):0;return valid.map(sample=>sample.slice(0,count));}

/** Match observed games in shared five-minute bands and the same home/away split. */
export function matchComparisonContext(samples:Game[][],market:Market){
 const groups=samples.map(sample=>{const bins=new Map<string,Game[]>();for(const game of sample){const result=value(game,market);if(!game.played||!Number.isFinite(game.minutes)||game.minutes<=0||result===null||!Number.isFinite(result))continue;const key=Math.floor(game.minutes/5)+':'+Number(game.home);bins.set(key,[...(bins.get(key)??[]),game]);}for(const games of bins.values())games.sort((a,b)=>b.date.localeCompare(a.date)||(b.gameId??'').localeCompare(a.gameId??''));return bins;});
 const buckets=groups.length<2?[]:[...groups[0].keys()].sort().flatMap(key=>{const count=Math.min(...groups.map(group=>group.get(key)?.length??0));return count?[{key,count,from:Number(key.split(':')[0])*5,home:key.endsWith(':1')}]:[];});
 return {buckets,samples:groups.map(group=>buckets.flatMap(({key,count})=>group.get(key)!.slice(0,count)).sort((a,b)=>b.date.localeCompare(a.date)))};
}
