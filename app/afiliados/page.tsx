import Link from 'next/link';
import {AuthLogo} from '../auth-ui';
import {requireChatGPTUser} from '../chatgpt-auth';
import {isAccountAdmin} from '../../lib/account-plan';
import AffiliatesPanel from '../../components/affiliates-panel';
export const dynamic='force-dynamic';
export const metadata={title:'Afiliados · Statlane',robots:{index:false,follow:false}};
export default async function Affiliates(){const user=await requireChatGPTUser('/afiliados');return <main className="affiliate-page"><nav className="affiliate-top"><AuthLogo/><Link className="button subtle" href="/cuenta">Volver a mi cuenta</Link></nav><AffiliatesPanel admin={isAccountAdmin(user.userId)} name={user.displayName}/></main>;}
