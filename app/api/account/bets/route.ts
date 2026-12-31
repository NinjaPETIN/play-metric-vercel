import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {PlanError} from '../../../../lib/account-plan';
import {databaseClient} from '../../../../lib/database-env';
import {BetTicketStore} from '../../../../lib/bet-ticket-store';
import {betAction} from '../../../../lib/bet-tickets';
import {betFeed,betInputs,canonicalBetLegs} from '../../../../lib/bet-ticket-feed';
export const maxDuration=60;
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(e:unknown)=>reply({error:e instanceof PlanError?e.message:'No pudimos actualizar tus apuestas. Reintentá en un momento.'},e instanceof PlanError?e.status:503);
async function actor(){const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para guardar y seguir tus tickets.');await accountRequestBudget(user.userId,'references',120);return user;}
export async function GET(request:Request){try{const user=await actor();if(new URL(request.url).search)throw new PlanError(400,'Consulta no válida.');return reply(await betFeed(user.userId));}catch(e){return fail(e);}}
export async function POST(request:Request){try{
 const user=await actor(),parsed=betAction.safeParse(await accountJson(request,16000));if(!parsed.success)throw new PlanError(400,'Revisá los jugadores, líneas y selecciones del ticket.');const a=parsed.data,store=new BetTicketStore(databaseClient());
 if(a.action==='remove'){await store.remove(user.userId,a.id,a.revision);return reply({removed:a.id});}
 const existing=(await store.list(user.userId)).find(t=>t.id===a.id);
 if(a.action==='settle'){if(!existing||existing.revision!==a.revision||!existing.legs[a.leg])throw new PlanError(409,'El ticket cambió. Actualizá antes de continuar.');const ticket={...existing,revision:a.revision+1,updatedAt:new Date().toISOString(),legs:existing.legs.map((leg,i)=>i===a.leg?{...leg,manual:a.result==='automatic'?null:a.result}:leg)};return reply({ticket:await store.save(user.userId,ticket,a.revision)});}
 if(a.revision>0&&(!existing||existing.revision!==a.revision))throw new PlanError(409,'El ticket cambió. Actualizá antes de editarlo.');
 const {calendar,data}=await betInputs();let legs;try{legs=canonicalBetLegs(a.legs,calendar,data);}catch(e){throw new PlanError(400,e instanceof Error?e.message:'Selección no válida.');}
 const now=new Date().toISOString(),ticket={id:a.id,revision:a.revision+1,title:a.title,legs,savedAt:existing?.savedAt??now,updatedAt:now};return reply({ticket:await store.save(user.userId,ticket,a.revision)});
}catch(e){return fail(e);}}
