import {ReadingJournalStore} from './reading-journal-store';
import type {Client} from '@libsql/client';
import {PlanError} from './account-plan';
import {notebookSelectionKey,type NotebookPick} from './notebook';
export class NotebookStore{
 constructor(private db:Client){}
 private prefix(user:string){return 'sl:notebook:v1:'+user+':';}
 async list(user:string):Promise<{key:string;pick:NotebookPick;savedAt:string;pinned?:boolean}[]>{
  const prefix=this.prefix(user),result=await this.db.execute({sql:'select key,payload from provider_cache where key>=? and key<? order by json_extract(payload,\'$.savedAt\') desc limit 100',args:[prefix,prefix+'\uffff']});
  return result.rows.map(row=>({...JSON.parse(String(row.payload)),key:String(row.key).slice(prefix.length)}));
 }
 async save(user:string,pick:NotebookPick){
  const prefix=this.prefix(user),selection=notebookSelectionKey(pick),row={key:selection,pick,savedAt:new Date().toISOString()},key=prefix+selection;
  // Keep old snapshots discoverable without rewriting or duplicating them.
  const legacy=await this.db.execute({sql:'select payload from provider_cache where key=?',args:[prefix+pick.id]});
  if(legacy.rows[0]){const old=JSON.parse(String(legacy.rows[0].payload)) as typeof row;if(old.pick.line===pick.line&&old.pick.side===pick.side)return {...old,key:pick.id};}
  await this.db.execute({sql:'insert into provider_cache(key,payload,expires_at) select ?,?,? where (select count(*) from provider_cache where key>=? and key<?)<100 on conflict(key) do nothing',args:[key,JSON.stringify(row),'9999-12-31T23:59:59.999Z',prefix,prefix+'\uffff']});
  const saved=await this.db.execute({sql:'select payload from provider_cache where key=?',args:[key]});
  if(!saved.rows[0])throw new PlanError(409,'Tu libreta llegó a 100 selecciones. Quitá una para guardar otra.');
  return JSON.parse(String(saved.rows[0].payload)) as typeof row;
 }
 async pin(user:string,id:string,pinned:boolean){
  const result=await this.db.execute({sql:"update provider_cache set payload=json_set(payload,'$.pinned',json(?)) where key=?",args:[JSON.stringify(pinned),this.prefix(user)+id]});
  if(!result.rowsAffected)throw new PlanError(404,'Selección no encontrada.');
 }
 async remove(user:string,id:string){await this.db.execute({sql:'delete from provider_cache where key=?',args:[this.prefix(user)+id]});await new ReadingJournalStore(this.db).remove(user,id);}
}
