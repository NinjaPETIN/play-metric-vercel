import {parseResearchSelection,researchPath} from './editorial-research';
export type RecentResearch={path:string;name:string;at:number};
export function recentResearch(raw:string,now=Date.now()):RecentResearch|null{
 try{const entry=JSON.parse(raw);if(!entry||typeof entry.name!=='string'||!entry.name.trim()||entry.name.length>100||typeof entry.path!=='string'||entry.path.length>10000||!/^\/mesa\?/.test(entry.path)||entry.path.includes('\\')||!Number.isFinite(entry.at)||entry.at>now+60000||now-entry.at>=7*86400000)return null;const url=new URL(entry.path,'https://statlane.invalid'),selection=parseResearchSelection(url.searchParams);if(!selection.players.length)return null;return {path:researchPath(selection),name:entry.name.trim(),at:entry.at};}catch{return null;}
}
