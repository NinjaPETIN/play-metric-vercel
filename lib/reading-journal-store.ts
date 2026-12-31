import type {Client} from '@libsql/client';
import {PlanError} from './account-plan';
import {emptyJournal,observationSignature,compactReadingEvents,type ReadingJournal,type ReadingObservation,type ReadingRules} from './reading-journal';
export class ReadingJournalStore{
 constructor(private db:Client){}
 private key(user:string,id:string){return 'sl:reading-journal:v1:'+user+':'+id;}
 async get(user:string,id:string):Promise<ReadingJournal>{const r=await this.db.execute({sql:'select payload from provider_cache where key=?',args:[this.key(user,id)]});return r.rows[0]?JSON.parse(String(r.rows[0].payload)):emptyJournal();}
 async latestMany(user:string,ids:string[]){const out=new Map<string,{rules:ReadingRules;event:ReadingObservation|null}>();if(!ids.length)return out;const keys=ids.map(id=>this.key(user,id)),r=await this.db.execute({sql:"select key,json_extract(payload,'$.rules') rules,json_extract(payload,'$.events[#-1]') event from provider_cache where key in ("+keys.map(()=>'?').join(',')+")",args:keys});for(const row of r.rows){const index=keys.indexOf(String(row.key));if(index>=0)try{out.set(ids[index],{rules:JSON.parse(String(row.rules)),event:row.event?JSON.parse(String(row.event)):null});}catch{}}return out;}
 private async write(user:string,id:string,next:ReadingJournal,expected:number){const key=this.key(user,id),owner='sl:notebook:v1:'+user+':'+id;const r=expected===0?await this.db.execute({sql:'insert into provider_cache(key,payload,expires_at) select ?,?,? where exists(select 1 from provider_cache where key=?) on conflict(key) do nothing',args:[key,JSON.stringify(next),'9999-12-31T23:59:59.999Z',owner]}):await this.db.execute({sql:"update provider_cache set payload=? where key=? and json_extract(payload,'$.revision')=? and exists(select 1 from provider_cache where key=?)",args:[JSON.stringify(next),key,expected,owner]});return r.rowsAffected>0;}
 async observe(user:string,id:string,event:ReadingObservation){
  for(let attempt=0;attempt<3;attempt++){const journal=await this.get(user,id),last=journal.events.at(-1);if(last&&(Date.parse(event.at)<Date.parse(last.at)||observationSignature(last)===observationSignature(event)))return journal;const events=[...journal.events,event],next={...journal,revision:journal.revision+1,events:compactReadingEvents(events),compacted:journal.compacted||events.length>120};if(await this.write(user,id,next,journal.revision))return next;}
  return this.get(user,id);
 }
 async conditions(user:string,id:string,rules:ReadingRules,revision:number,startsAt:string,now=Date.now()){
  if(!Number.isFinite(Date.parse(startsAt))||now>=Date.parse(startsAt))throw new PlanError(409,'Las condiciones quedan fijadas cuando comienza el partido.');
  const journal=await this.get(user,id);if(journal.revision!==revision)throw new PlanError(409,'La lectura cambió. Actualizá antes de guardar.');
  const next={...journal,rules,revision:revision+1,ruleHistory:[...journal.ruleHistory,{at:new Date(now).toISOString(),rules}].slice(-40)};
  if(!await this.write(user,id,next,revision))throw new PlanError(409,'La lectura cambió en otra ventana. Actualizá antes de guardar.');return next;
 }
 async remove(user:string,id:string){await this.db.execute({sql:'delete from provider_cache where key=?',args:[this.key(user,id)]});}
}
