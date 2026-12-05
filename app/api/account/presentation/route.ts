import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {PlanError} from '../../../../lib/account-plan';
import {visualPatch} from '../../../../lib/experience-continuity';
import {readVisualPreferences,saveVisualPreferences} from '../../../../lib/presentation-store';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(error:unknown)=>reply({error:error instanceof PlanError?error.message:'No pudimos guardar tus preferencias. Podés reintentar.'},error instanceof PlanError?error.status:503);
async function identity(){const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para sincronizar tus preferencias.');return user.userId;}
export async function GET(){try{return reply({preferences:await readVisualPreferences(await identity())});}catch(e){return fail(e);}}
export async function POST(request:Request){try{const id=await identity(),patch=visualPatch(await accountJson(request,1024));if(!patch)throw new PlanError(400,'Preferencias no válidas.');return reply({preferences:await saveVisualPreferences(id,patch)});}catch(e){return fail(e);}}
