import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isAccountAdmin,PlanError} from '../../../../lib/account-plan';
import {accountJson} from '../../../../lib/account-security';
import {resolveSupport} from '../../../../lib/support-requests';
const headers={'Cache-Control':'private, no-store'};
export async function POST(request:Request){try{const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá a tu cuenta.');if(!isAccountAdmin(user.userId))throw new PlanError(403,'Acceso privado.');const parsed=z.object({id:z.uuid(),status:z.enum(['pending','resolved'])}).strict().safeParse(await accountJson(request,1024));if(!parsed.success)throw new PlanError(400,'Solicitud no válida.');await resolveSupport(parsed.data.id,parsed.data.status);return Response.json({ok:true},{headers});}catch(error){return Response.json({error:error instanceof PlanError?error.message:'No pudimos actualizar la solicitud.'},{status:error instanceof PlanError?error.status:503,headers});}}
