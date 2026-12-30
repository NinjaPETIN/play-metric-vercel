import type {CalendarGame} from './calendar-live';
export type NotebookQuality={status:'ready'|'pending'|'unverified';checkedAt:string|null;pending:{id:string;home:string;away:string}[]};
export function notebookQuality(games:CalendarGame[],imported:{id:string}[],report:{checkedAt?:string;status?:string}|null,stale:boolean,now=Date.now()):NotebookQuality{
 const ids=new Set(imported.map(g=>g.id));
 const pending=games.filter(g=>g.competition==='regular'&&g.status===3&&Date.parse(g.date)>=now-7*86400000&&!ids.has(g.id)).slice(0,30).map(({id,home,away})=>({id,home,away}));
 const checked=Date.parse(report?.checkedAt??''),verified=!stale&&Number.isFinite(checked)&&checked<=now+300000&&now-checked<45*60000&&report?.status==='ready';
 return {status:pending.length?'pending':verified?'ready':'unverified',checkedAt:Number.isFinite(checked)?report!.checkedAt!:null,pending};
}
