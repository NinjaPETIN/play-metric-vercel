import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {isAccountAdmin,PlanError} from '../../../../lib/account-plan';
import {consumeBudget} from '../../../../lib/metrics-budget';
import {CommunityError,ensureSocialUser,readCommunity,writeCommunity} from '../../../../lib/community-store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
export async function POST(req:Request){
 try{
  const body=await accountJson(req,1_100_000),user=await getChatGPTUser();
  if(!user)throw new CommunityError(401,'Iniciá sesión para editar tu perfil.');
  if(!await consumeBudget('social-profile:'+user.userId,6,60000))throw new CommunityError(429,'Esperá un minuto antes de volver a guardar.');
  await ensureSocialUser(user.userId,user.fullName??user.displayName);
  await writeCommunity(user.userId,{...body,action:'profile'});
  return reply(await readCommunity(user.userId,{view:'profile'},isAccountAdmin(user.userId)));
 }catch(e){return reply({error:e instanceof CommunityError||e instanceof PlanError?e.message:'No pudimos guardar tu perfil. Volvé a intentar.'},e instanceof CommunityError||e instanceof PlanError?e.status:503);}
}
