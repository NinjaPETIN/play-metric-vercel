import {validDisplayName} from '../../../../lib/account-profile';
import {cookies} from 'next/headers';
import {z} from 'zod';
import {AffiliateStore} from '../../../../lib/affiliate-store';
import {affiliateUser,affiliateReply,affiliateFailure} from '../../../../lib/affiliate-api';
import {accountJson} from '../../../../lib/account-security';
import {consumeBudget} from '../../../../lib/metrics-budget';
import {AffiliateError,REFERRAL_COOKIE} from '../../../../lib/affiliate-types';
export async function GET(){try{const user=await affiliateUser();return affiliateReply(await new AffiliateStore().dashboard(user.userId));}catch(e){return affiliateFailure(e);}}
export async function POST(request:Request){try{const user=await affiliateUser(),body=await accountJson(request,2048);if(!await consumeBudget('affiliate:'+user.userId,15,60000))throw new AffiliateError(429,'Esperá un minuto antes de intentar otra vez.');const store=new AffiliateStore();if(body.action==='apply'){const input=z.object({action:z.literal('apply'),code:z.string().max(24),name:z.string().min(2).max(60),accepted:z.literal(true)}).strict().parse(body);return affiliateReply(await store.apply(user.userId,validDisplayName(input.name),input.code));}const input=z.object({action:z.literal('claim'),code:z.string().max(24).optional()}).strict().parse(body),jar=await cookies(),code=input.code??jar.get(REFERRAL_COOKIE)?.value;if(!code)return affiliateReply({ok:true});try{const result=await store.claim(user.userId,code);jar.delete(REFERRAL_COOKIE);return affiliateReply(result);}catch(error){if(error instanceof AffiliateError&&[400,409].includes(error.status))jar.delete(REFERRAL_COOKIE);throw error;}}catch(e){return affiliateFailure(e);}}
