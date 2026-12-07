import {membershipTier,type PlanTier} from './plan-catalog';
import {env} from '@/lib/database-env';
import {getChatGPTUser} from '../app/chatgpt-auth';
import {reservePlayerSlot} from './player-usage-store';
export const DAILY_PLAYER_LIMIT=5;
export class PlanError extends Error{constructor(public status:number,message:string){super(message);}}
export function usageDay(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
export type AccountPlan={plan:'free'|'pro';tier?:PlanTier;used:number;limit:number|null;remaining:number|null;playerIds:string[];day:string;resetsAt:string};
export function isAccountAdmin(userId:string){return Boolean(process.env.ADMIN_USER_ID)&&userId===process.env.ADMIN_USER_ID;}
async function identity(){const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Iniciá sesión para consultar jugadores.');return user;}
async function membership(userId:string):Promise<PlanTier>{const row=await env.DB!.prepare('SELECT payload FROM provider_cache WHERE key=?').bind('pm:membership:'+userId).first<{payload:string}>();if(!row)return 'free';try{return membershipTier(JSON.parse(row.payload));}catch{return 'free';}}
function state(ids:string[],tier:PlanTier,day:string):AccountPlan{const tomorrow=new Date(day+'T03:00:00Z');tomorrow.setUTCDate(tomorrow.getUTCDate()+1);const pro=tier!=='free';return {plan:pro?'pro':'free',tier,used:ids.length,limit:pro?null:DAILY_PLAYER_LIMIT,remaining:pro?null:Math.max(0,DAILY_PLAYER_LIMIT-ids.length),playerIds:ids,day,resetsAt:tomorrow.toISOString()};}
export async function accountPlan(){
 const user=await identity(),day=usageDay();
 if(isAccountAdmin(user.userId))return state([],'elite',day);
 const [pro,row]=await Promise.all([membership(user.userId),env.DB!.prepare('SELECT payload FROM provider_cache WHERE key=?').bind('pm:usage:'+user.userId+':'+day).first<{payload:string}>()]);
 return state(row?JSON.parse(row.payload).playerIds:[],pro,day);
}
export async function authorizePlayer(id:string){if(!/^\d{1,10}$/.test(id))throw new PlanError(400,'Jugador no válido.');const u=await identity(),day=usageDay();if(isAccountAdmin(u.userId))return state([],'elite',day);const tier=await membership(u.userId);if(tier!=='free')return state([],tier,day);
 // One conditional UPSERT is atomic: simultaneous tabs cannot spend a sixth slot.
 const ids=await reservePlayerSlot(u.userId,id,day,DAILY_PLAYER_LIMIT);if(!ids)throw new PlanError(429,'Alcanzaste los 5 jugadores de hoy. Podés volver a los que ya abriste o consultar nuevos mañana.');return state(ids,'free',day);}
export function basicPlayer(player:Record<string,unknown>,pro:boolean) {
 if(pro)return player;
 const traits=player.traits;
 const sources=traits&&typeof traits==='object'&&'sources' in traits?traits.sources:null;
 return {...player,leagueContext:null,traits:traits&&typeof traits==='object'
  ?{...traits,sources:{...(sources&&typeof sources==='object'?sources:{}),shots:null,passes:null,defense:null}}
  :traits};
}
