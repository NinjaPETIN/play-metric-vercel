import {accountJson} from '../../../lib/account-security';
import {PlanError} from '../../../lib/account-plan';
import {supportSchema,submitSupport} from '../../../lib/support-requests';
const headers={'Cache-Control':'private, no-store'};
export async function POST(request:Request){try{const parsed=supportSchema.safeParse(await accountJson(request,8192));if(!parsed.success)throw new PlanError(400,'Revisá tu nombre, correo y mensaje, y aceptá el uso de los datos para responder.');return Response.json(await submitSupport(request,parsed.data),{headers});}catch(error){const status=error instanceof PlanError?error.status:503;return Response.json({error:error instanceof PlanError?error.message:'No pudimos confirmar el registro. Reintentá el mismo envío para obtener su constancia.'},{status,headers:{...headers,...(status===429?{'Retry-After':'3600'}:{})}});}}
