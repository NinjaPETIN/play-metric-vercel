import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {PlanError} from '../../../../lib/account-plan';
import {databaseClient} from '../../../../lib/database-env';
import {ResearchStore} from '../../../../lib/research-store';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function GET(request:Request){try{const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para consultar tus versiones.');const id=z.string().uuid().safeParse(new URL(request.url).searchParams.get('id'));if(!id.success)throw new PlanError(400,'Análisis no válido.');await accountRequestBudget(user.userId,'references');return reply({versions:await new ResearchStore(databaseClient()).versions(id.data,user.userId)});}catch(e){return reply({error:e instanceof PlanError?e.message:'No pudimos consultar las versiones.'},e instanceof PlanError?e.status:503);}}
