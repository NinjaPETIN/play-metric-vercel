import type {Client} from '@libsql/client';
import {notebookMarkets,notebookVersion,settleNotebook,type NotebookPick} from './notebook';
import type {Player} from './data';
import type {CalendarGame} from './calendar-live';
import type {TeamGame} from './nba-snapshot';
import type {NotebookQuality} from './notebook-quality';
const prefix='sl:notebook:prospective:v1:';
export type ProspectiveRecord={pick:NotebookPick;capturedAt:string};
export class NotebookProspectiveStore{
 constructor(private db:Client){}
 async capture(picks:NotebookPick[],quality:NotebookQuality,now=Date.now()){
  if(quality.status!=='ready')return {recorded:0,duplicates:0,blocked:true};
  await this.db.execute({sql:'delete from provider_cache where key>=? and key<? and expires_at<?',args:[prefix,prefix+'\uffff',new Date(now).toISOString()]});
  let recorded=0,duplicates=0,capacity=0;
  for(const pick of picks){
   const until=Date.parse(pick.game.startsAt)-now,source=Date.parse(pick.sourceAt),generated=Date.parse(pick.generatedAt);
   if(pick.version!==notebookVersion||pick.reference==='custom'||until<15*60000||until>120*60000||!Number.isFinite(source)||source>now+5000||!Number.isFinite(generated)||generated>now+5000||now-generated>5*60000)continue;
   const key=prefix+pick.version+':'+pick.id;
   const r=await this.db.execute({sql:'insert into provider_cache(key,payload,expires_at) select ?,?,? where (select count(*) from provider_cache where key>=? and key<?)<10000 on conflict(key) do nothing',args:[key,JSON.stringify({pick,capturedAt:new Date(now).toISOString()}),new Date(now+60*86400000).toISOString(),prefix,prefix+'\uffff']});
   if(r.rowsAffected)recorded++;else{const existing=await this.db.execute({sql:'select key from provider_cache where key=?',args:[key]});if(existing.rows.length)duplicates++;else capacity++;}
  }
  return {recorded,duplicates,capacity,blocked:false};
 }
 async list(now=Date.now()){
  const rows:ProspectiveRecord[]=[];let cursor=prefix;
  for(let page=0;page<100;page++){
   const r=await this.db.execute({sql:'select key,payload from provider_cache where key>? and key<? and expires_at>=? order by key limit 100',args:[cursor,prefix+'\uffff',new Date(now).toISOString()]});
   for(const row of r.rows)rows.push(JSON.parse(String(row.payload)) as ProspectiveRecord);
   if(r.rows.length<100)break;cursor=String(r.rows.at(-1)!.key);
  }
  return rows;
 }
}
export function evaluateProspective(records:ProspectiveRecord[],players:Player[],calendar:CalendarGame[],completed:TeamGame[],season:number){
 const metrics=Object.fromEntries(notebookMarkets.map(m=>[m,{n:0,pending:0,void:0,excluded:0,mae:null as number|null,baselineMae:null as number|null,bias:null as number|null,absolute:0,baseline:0,signed:0}]));
 for(const {pick,capturedAt} of records){
  const s=metrics[pick.market];if(!s)continue;
  const fixture=calendar.find(g=>g.id===pick.game.id),at=Date.parse(capturedAt),start=Date.parse(fixture?.startsAt??pick.game.startsAt);
  if(pick.version!==notebookVersion||pick.season!==season||!Number.isFinite(at)||!Number.isFinite(start)||at>=start){s.excluded++;continue;}
  const result=settleNotebook(pick,players,calendar,completed);
  if(result.status==='void'){s.void++;continue;}
  if(result.value===null){s.pending++;continue;}
  if(!fixture?.startsAt){s.excluded++;continue;}
  const delta=pick.projection-result.value;s.n++;s.absolute+=Math.abs(delta);s.signed+=delta;s.baseline+=Math.abs(pick.average-result.value);
 }
 const round=(n:number)=>Math.round(n*100)/100;
 return {version:notebookVersion,window:{minMinutes:15,maxMinutes:120},retentionDays:60,recorded:records.length,from:records.map(r=>r.capturedAt).sort()[0]??null,metrics:Object.fromEntries(Object.entries(metrics).map(([market,s])=>[market,{n:s.n,pending:s.pending,void:s.void,excluded:s.excluded,mae:s.n?round(s.absolute/s.n):null,baselineMae:s.n?round(s.baseline/s.n):null,bias:s.n?round(s.signed/s.n):null}]))};
}
export type NotebookProspective=ReturnType<typeof evaluateProspective>;
