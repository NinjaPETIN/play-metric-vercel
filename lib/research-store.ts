import {randomUUID,createHash} from 'node:crypto';
import type {Client} from '@libsql/client';
import type {ResearchSelection,BlindOutcome} from './editorial-research';
import type {Game} from './analytics';
import {PlanError} from './account-plan';

export type DeskNote={id:string;player:string;game:string;date:string;body:string;author:string;at:string};
export type DeskVersion={selection:ResearchSelection;revision:number;at:string|null};
type Desk={versions?:DeskVersion[];id:string;owner:string;members:Record<string,string>;selection:ResearchSelection;notes:DeskNote[];revision:number;createdAt:string};
export type PublicDesk={id:string;members:string[];selection:ResearchSelection;notes:DeskNote[];revision:number;isOwner:boolean;joined:boolean};
export type DeskSummary={id:string;selection:ResearchSelection;createdAt:string;members:number};
export type BlindReading={note:string;question:string;at:string;version:string;sample:Game[];outcome:BlindOutcome};
const boardKey=(id:string)=>'sl:research:desk:v1:'+id;
const memberPrefix=(user:string)=>'sl:research:member:v1:'+user+':';
const readingKey=(user:string,player:string,game:string)=>'sl:research:blind:v1:'+user+':'+player+':'+game;
export const researchVersion=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export class ResearchStore{
 constructor(private db:Client){}
 private async read(id:string){const r=await this.db.execute({sql:'select payload from provider_cache where key=? and expires_at>?',args:[boardKey(id),new Date().toISOString()]});if(!r.rows[0])throw new PlanError(404,'Esta mesa no está disponible.');const raw=String(r.rows[0].payload);return {raw,desk:JSON.parse(raw) as Desk};}
 private public(desk:Desk,user:string):PublicDesk{return {id:desk.id,members:Object.values(desk.members),selection:desk.selection,notes:desk.notes,revision:desk.revision,isOwner:desk.owner===user,joined:Object.hasOwn(desk.members,user)};}
 async versions(id:string,user:string){const {desk}=await this.read(id);if(desk.owner!==user)throw new PlanError(403,'Solo quien creó el análisis puede recuperar sus versiones.');return desk.versions??[{selection:desk.selection,revision:desk.revision,at:null}];}
 async get(id:string,user:string){return this.public((await this.read(id)).desk,user);}
 async list(user:string):Promise<DeskSummary[]>{const prefix=memberPrefix(user),rows=await this.db.execute({sql:"select b.payload from provider_cache m join provider_cache b on b.key=? || json_extract(m.payload,'$.id') where m.key>=? and m.key<? and b.expires_at>? order by json_extract(b.payload,'$.createdAt') desc limit 24",args:['sl:research:desk:v1:',prefix,prefix+'\uffff',new Date().toISOString()]});return rows.rows.map(row=>{const d=JSON.parse(String(row.payload)) as Desk;return {id:d.id,selection:d.selection,createdAt:d.createdAt,members:Object.keys(d.members).length};});}
 async create(user:string,name:string,selection:ResearchSelection){const id=randomUUID(),desk:Desk={id,owner:user,members:{[user]:name},selection,notes:[],revision:1,createdAt:new Date().toISOString()},expires=new Date(Date.now()+90*86400000).toISOString();desk.versions=[{selection,revision:1,at:desk.createdAt}];await this.db.batch([{sql:'insert into provider_cache(key,payload,expires_at) values(?,?,?)',args:[boardKey(id),JSON.stringify(desk),expires]},{sql:'insert into provider_cache(key,payload,expires_at) values(?,?,?)',args:[memberPrefix(user)+id,JSON.stringify({id}),expires]}],'write');return this.public(desk,user);}
 async change(id:string,user:string,change:{kind:'join';name:string}|{kind:'note';note:Omit<DeskNote,'id'|'author'|'at'>}|{kind:'selection';selection:ResearchSelection;revision:number}){
  for(let attempt=0;attempt<5;attempt++){
   const {raw,desk}=await this.read(id);
   if(change.kind==='join'){if(!Object.hasOwn(desk.members,user)&&Object.keys(desk.members).length>=20)throw new PlanError(409,'Esta mesa alcanzó sus 20 participantes.');desk.members[user]=change.name;}
   else if(change.kind==='selection'){if(desk.owner!==user)throw new PlanError(403,'Solo quien creó la mesa puede cambiar su selección.');if(desk.revision!==change.revision)throw new PlanError(409,'La mesa cambió. Actualizala antes de guardar.');if(!desk.versions?.length)desk.versions=[{selection:desk.selection,revision:desk.revision,at:desk.createdAt}];desk.selection=change.selection;desk.versions=[...desk.versions,{selection:change.selection,revision:desk.revision+1,at:new Date().toISOString()}].slice(-20);}
   else {if(!Object.hasOwn(desk.members,user))throw new PlanError(403,'Sumate a la mesa para agregar una nota.');if(!desk.selection.players.includes(change.note.player))throw new PlanError(400,'El jugador no pertenece a esta mesa.');if(desk.notes.length>=100)throw new PlanError(409,'La mesa alcanzó sus 100 anotaciones.');desk.notes.push({...change.note,id:randomUUID(),author:desk.members[user],at:new Date().toISOString()});}
   desk.revision++;
   const written=await this.db.execute({sql:'update provider_cache set payload=? where key=? and payload=?',args:[JSON.stringify(desk),boardKey(id),raw]});if(written.rowsAffected){if(change.kind==='join')await this.db.execute({sql:'insert into provider_cache(key,payload,expires_at) values(?,?,?) on conflict(key) do update set payload=excluded.payload,expires_at=excluded.expires_at',args:[memberPrefix(user)+id,JSON.stringify({id}),new Date(Date.parse(desk.createdAt)+90*86400000).toISOString()]});return this.public(desk,user);}
  }
  throw new PlanError(409,'Hubo cambios simultáneos. Volvé a intentar.');
 }
 async reading(user:string,player:string,game:string){const r=await this.db.execute({sql:'select payload from provider_cache where key=?',args:[readingKey(user,player,game)]});return r.rows[0]?JSON.parse(String(r.rows[0].payload)) as BlindReading:null;}
 async reveal(user:string,player:string,game:string,reading:BlindReading){
  await this.db.execute({sql:'insert into provider_cache(key,payload,expires_at) values(?,?,?) on conflict(key) do nothing',args:[readingKey(user,player,game),JSON.stringify(reading),'2100-01-01T00:00:00Z']});
  return (await this.reading(user,player,game))!;
 }
}
