import {getChatGPTUser} from '../../../../chatgpt-auth';
import {accountRequestBudget} from '../../../../../lib/account-request-budget';
import {betOptions} from '../../../../../lib/bet-ticket-feed';
import {PlanError} from '../../../../../lib/account-plan';
export async function GET(){const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};try{const user=await getChatGPTUser();if(!user)return Response.json({error:'Ingresá para cargar un ticket.'},{status:401,headers});await accountRequestBudget(user.userId,'references');return Response.json(await betOptions(),{headers});}catch(e){return Response.json({error:e instanceof PlanError?e.message:'No pudimos cargar los jugadores y partidos.'},{status:e instanceof PlanError?e.status:503,headers});}}
