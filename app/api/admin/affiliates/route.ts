import {AffiliateStore} from '../../../../lib/affiliate-store';
import {affiliateUser,affiliateReply,affiliateFailure} from '../../../../lib/affiliate-api';
import {affiliateAdminAction,AffiliateError} from '../../../../lib/affiliate-types';
import {accountJson} from '../../../../lib/account-security';
import {consumeBudget} from '../../../../lib/metrics-budget';
export async function GET(){try{await affiliateUser(true);return affiliateReply(await new AffiliateStore().admin());}catch(e){return affiliateFailure(e);}}
export async function POST(request:Request){try{const user=await affiliateUser(true),body=affiliateAdminAction.parse(await accountJson(request,4096));if(!await consumeBudget('affiliate-admin:'+user.userId,30,60000))throw new AffiliateError(429,'Esperá un minuto antes de volver a guardar.');return affiliateReply(await new AffiliateStore().manage(user.userId,body));}catch(e){return affiliateFailure(e);}}
