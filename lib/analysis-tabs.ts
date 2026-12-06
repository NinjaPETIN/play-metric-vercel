import {markets,type Market} from './analytics';
import {reportPath} from './report-context';
export type AnalysisTab={id:string;name:string;market:Market;path:string;at:number};
export function analysisTabPath(raw:string){
 if(raw.length>12000||!/^\/jugadores\/[a-z0-9-]+(?:\?|$)/.test(raw)||raw.includes('\\')||/[\u0000-\u001f]/.test(raw))return null;
 try{const clean=reportPath(raw),url=new URL(clean,'https://statlane.invalid'),q=url.searchParams;if(!/^\/jugadores\/[a-z0-9-]+$/.test(url.pathname)||!Object.hasOwn(markets,q.get('stat')??'')||!/^20\d{2}$/.test(q.get('season')??'')||q.has('line')&&(!Number.isFinite(Number(q.get('line')))||Number(q.get('line'))<0||Number(q.get('line'))>200))return null;q.delete('shared');q.delete('sharedSummary');q.set('snapshot','1');q.sort();return url.pathname+'?'+q;}catch{return null;}
}
export function readAnalysisTabs(raw:string|null,now=Date.now()):AnalysisTab[]{
 try{if(!raw||raw.length>100000)return [];const rows=JSON.parse(raw);if(!Array.isArray(rows))return [];const seen=new Set<string>();return rows.slice(-8).flatMap(row=>{if(!row||typeof row.id!=='string'||!/^\d{1,10}$/.test(row.id)||seen.has(row.id)||typeof row.name!=='string'||!row.name.trim()||row.name.length>100||typeof row.market!=='string'||!Object.hasOwn(markets,row.market)||typeof row.path!=='string'||!Number.isFinite(row.at)||row.at>now+60000||now-row.at>7*86400000)return [];const path=analysisTabPath(row.path);if(!path||new URL(path,'https://statlane.invalid').searchParams.get('stat')!==row.market)return [];seen.add(row.id);return [{id:row.id,name:row.name,market:row.market as Market,path,at:row.at}];});}catch{return [];}
}
export function rememberAnalysisTab(tabs:AnalysisTab[],tab:AnalysisTab){return tabs.some(row=>row.id===tab.id)?tabs.map(row=>row.id===tab.id?tab:row):[...tabs,tab].slice(-8);}
