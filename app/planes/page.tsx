import {getChatGPTUser} from '../chatgpt-auth';
import {accountPlan,isAccountAdmin} from '../../lib/account-plan';
import {accountTier} from '../../lib/plan-catalog';
import {readCommercialSettings} from '../../lib/commercial-store';
import {publicCommercial} from '../../lib/commercial-settings';
import PlansContent from '../../components/plans-content';
export const dynamic='force-dynamic';
export const metadata={title:'Planes Pro y Elite | Statlane',description:'Compará los planes Gratis, Pro y Elite. Precios mensuales en USD y beneficios de cada nivel.'};
export default async function Plans(){const user=await getChatGPTUser(),usage=user?await accountPlan():null;return <PlansContent tier={usage?accountTier(usage):'free'} authenticated={!!user} admin={!!user&&isAccountAdmin(user.userId)} commercial={publicCommercial(await readCommercialSettings())}/>;}
