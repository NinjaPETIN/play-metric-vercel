import {accountPlan,PlanError} from './account-plan';
import {accountTier} from './plan-catalog';
import {getChatGPTUser} from '../app/chatgpt-auth';
export async function eliteActor(required=true,deps={user:getChatGPTUser,plan:accountPlan}){const user=await deps.user();if(!user)throw new PlanError(401,'Ingresá para abrir tu espacio privado.');const elite=accountTier(await deps.plan())==='elite';if(required&&!elite)throw new PlanError(403,'Esta herramienta está incluida en Elite. Tus funciones Pro se conservan.');return {user,elite};}
