import EditorialShell from '../../components/editorial/shell';
import {getChatGPTUser} from '../chatgpt-auth';
import {accountPlan} from '../../lib/account-plan';
export default async function ResearchLayout({children}:{children:React.ReactNode}){const user=await getChatGPTUser(),plan=user?await accountPlan().catch(()=>null):null;return <EditorialShell accountScope={user?.userId??'guest'} name={user?.fullName??(user?'Mi cuenta':null)} tier={plan?.tier??plan?.plan??'free'}>{children}</EditorialShell>;}
