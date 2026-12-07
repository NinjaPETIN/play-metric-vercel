import {z} from 'zod';
import {eliteActor} from '../../../../../lib/elite-access';
import {accountJson} from '../../../../../lib/account-security';
import {consumeBudget} from '../../../../../lib/metrics-budget';
import {eliteDraftSchema} from '../../../../../lib/elite-library';
import {listEliteEntries,readEliteEntry,createEliteEntry,updateEliteEntry,deleteEliteEntry} from '../../../../../lib/elite-store';
import {createEliteResolver} from '../../../../../lib/elite-resolver';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const action=z.discriminatedUnion('operation',[z.object({operation:z.literal('create'),requestId:z.uuid(),draft:eliteDraftSchema}).strict(),z.object({operation:z.literal('edit'),id:z.uuid(),revision:z.uuid(),title:z.string().trim().min(1).max(100),folder:z.string().trim().max(40),notes:z.string().trim().max(2400),pinned:z.boolean()}).strict(),z.object({operation:z.literal('review'),id:z.uuid(),revision:z.uuid()}).strict(),z.object({operation:z.literal('delete'),id:z.uuid(),revision:z.uuid()}).strict()]);
export const maxDuration=30;
export async function GET(){try{const actor=await eliteActor(false);return reply({entries:await listEliteEntries(actor.user.userId),elite:actor.elite});}catch(error){return failure(error);}}
export async function POST(request:Request){try{const actor=await eliteActor(false),body=action.parse(await accountJson(request,24000));if(body.operation!=='delete'&&!actor.elite)return reply({error:'Elite habilita guardar y actualizar análisis. Tus archivos existentes siguen disponibles.'},403);if(!await consumeBudget('elite-write:'+actor.user.userId,40,60000))return reply({error:'Esperá un momento antes de guardar otro cambio.'},429);
 const user=actor.user.userId;
 if(body.operation==='delete'){await deleteEliteEntry(user,body.id,body.revision);return reply({ok:true});}
 if(body.operation==='edit'){const item=await readEliteEntry(user,body.id);if(item?.kind==='template'&&body.pinned)return reply({error:'Aplicá la plantilla a un jugador antes de fijarla.'},400);const {title,folder,notes,pinned}=body;return reply({entry:await updateEliteEntry(user,body.id,body.revision,{title,folder,notes,pinned})});}
 const resolve=createEliteResolver();
 if(body.operation==='review'){const entry=await readEliteEntry(user,body.id);if(!entry)return reply({error:'Análisis no disponible.'},404);const a=await resolve(entry.config),b=entry.secondary?await resolve(entry.secondary):null;return reply({entry:await updateEliteEntry(user,entry.id,body.revision,{baseline:{a:a.sample.summary,...(b?{b:b.sample.summary}:{})}})});}
 const existing=await readEliteEntry(user,body.requestId);if(existing){const keys=['kind','title','folder','notes','pinned','config','secondary'] as const;if(keys.some(k=>JSON.stringify(existing[k])!==JSON.stringify(body.draft[k])))return reply({error:'La solicitud ya se usó para otro análisis.'},409);return reply({entry:existing});}
 const a=await resolve(body.draft.config),b=body.draft.secondary?await resolve(body.draft.secondary):null;return reply({entry:await createEliteEntry(user,body.draft,{a:a.sample.summary,...(b?{b:b.sample.summary}:{})},{name:a.person.name,team:a.person.currentTeam??null},Date.now(),body.requestId)});
 }catch(error){return failure(error);}}
function failure(error:unknown){const status=(error as {status?:number}).status??(error instanceof z.ZodError?400:503);return reply({error:error instanceof z.ZodError?'Revisá el título, los filtros y los datos del análisis.':status===503?'No pudimos completar el análisis. La biblioteca guardada se conserva.':error instanceof Error?error.message:'Solicitud no válida.'},status);}
