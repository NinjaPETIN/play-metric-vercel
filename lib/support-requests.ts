import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {database} from './database-env';
import {consumeBudget,connectionHash} from './metrics-budget';
import {PlanError} from './account-plan';
export {supportKinds} from './support-kinds';
export const supportSchema=z.object({id:z.uuid(),kind:z.enum(['consulta','acceso','rectificacion','supresion','arrepentimiento','baja']),name:z.string().trim().min(2).max(100),email:z.email().max(254).transform(s=>s.toLowerCase()),message:z.string().trim().min(10).max(2000),accepted:z.boolean().optional(),website:z.string().max(120).optional()}).strict();
export type SupportInput=z.infer<typeof supportSchema>;
export type SupportRecord=Omit<SupportInput,'website'|'accepted'>&{createdAt:string;status:'pending'|'resolved';receipt:string};
const prefix='sl:support:request:';
async function ready(){await database.prepare('create table if not exists provider_cache(key text primary key,payload text not null,expires_at text not null)').run();}
function same(a:SupportRecord,b:SupportInput){return a.kind===b.kind&&a.name===b.name&&a.email===b.email&&a.message===b.message;}
export async function submitSupport(request:Request,input:SupportInput,now=Date.now()){
 if(input.website)throw new PlanError(400,'No pudimos verificar el envío. Revisá los campos y volvé a intentar.');
 await ready();
 if(!await consumeBudget('support:global-minute',30,60000,now)||!await consumeBudget('support:global-day',200,86400000,now))throw new PlanError(429,'Hay muchas solicitudes. Intentá nuevamente más tarde.');
 await database.prepare('delete from provider_cache where key=? and expires_at<=?').bind(prefix+input.id,new Date(now).toISOString()).run();
 const old=await database.prepare('select payload from provider_cache where key=?').bind(prefix+input.id).first<{payload:string}>();
 if(old){const previous=JSON.parse(old.payload) as SupportRecord;if(!same(previous,input))throw new PlanError(409,'El envío cambió. Volvé a abrir el formulario para iniciar otra solicitud.');return {receipt:previous.receipt,createdAt:previous.createdAt,duplicate:true};}
 const secret=process.env.COLLECTOR_SECRET,connection=secret&&secret.length>=32?connectionHash(request,secret,now):'shared';
 if(!await consumeBudget('support:connection:'+connection,5,3600000,now))throw new PlanError(429,'Ya recibimos varias solicitudes de esta conexión. Intentá más tarde.');
 const createdAt=new Date(now).toISOString(),record:SupportRecord={id:input.id,kind:input.kind,name:input.name,email:input.email,message:input.message,createdAt,status:'pending',receipt:'SL-'+randomUUID().toUpperCase()};
 const result=await database.prepare('insert into provider_cache(key,payload,expires_at) values(?,?,?) on conflict(key) do nothing').bind(prefix+input.id,JSON.stringify(record),new Date(now+180*86400000).toISOString()).run();
 if(!result.meta.changes){const saved=await database.prepare('select payload from provider_cache where key=?').bind(prefix+input.id).first<{payload:string}>();if(!saved)throw Error('Missing saved request');const previous=JSON.parse(saved.payload) as SupportRecord;if(!same(previous,input))throw new PlanError(409,'Ya existe una solicitud distinta con este identificador.');return {receipt:previous.receipt,createdAt:previous.createdAt,duplicate:true};}
 await database.prepare("delete from provider_cache where key in(select key from provider_cache where ((key>=? and key<?) or key like 'pm:limit:metrics:support:%') and expires_at<? limit 100)").bind(prefix,prefix+'\uffff',createdAt).run().catch(()=>{});
 return {receipt:record.receipt,createdAt,duplicate:false};
}
export async function readSupportRequests(now=Date.now()){
 await ready();const rows=await database.prepare("select payload from provider_cache where key>=? and key<? and expires_at>? order by case json_extract(payload,'$.status') when 'pending' then 0 else 1 end,json_extract(payload,'$.createdAt') desc limit 100").bind(prefix,prefix+'\uffff',new Date(now).toISOString()).all<{payload:string}>();return rows.results.map(r=>JSON.parse(r.payload) as SupportRecord);
}
export async function resolveSupport(id:string,status:'pending'|'resolved'){
 await ready();const result=await database.prepare("update provider_cache set payload=json_set(payload,'$.status',?) where key=? and expires_at>?").bind(status,prefix+id,new Date().toISOString()).run();if(!result.meta.changes)throw new PlanError(404,'La solicitud no está disponible.');
}
