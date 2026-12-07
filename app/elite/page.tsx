import {requireChatGPTUser} from '../chatgpt-auth';
import {accountPlan} from '../../lib/account-plan';
import {accountTier} from '../../lib/plan-catalog';
import EliteWorkspace from '../../components/elite-workspace';
export const dynamic='force-dynamic';
export const metadata={title:'Biblioteca Elite · Statlane'};
export default async function ElitePage(){await requireChatGPTUser('/elite');const plan=await accountPlan();return <EliteWorkspace elite={accountTier(plan)==='elite'}/>;}
