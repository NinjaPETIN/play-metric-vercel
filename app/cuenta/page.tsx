import {legalProfile} from '../../lib/legal-profile';
import AccountView from '../../components/account-view';
import {readCommercialSettings} from '../../lib/commercial-store';
import {profileFor} from '../../lib/account-profile';
import {listCodes} from '../../lib/pro-codes';
import {database} from '../../lib/database-env';
import {requireChatGPTUser} from '../chatgpt-auth';
import {accountPlan,isAccountAdmin} from '../../lib/account-plan';
export const dynamic='force-dynamic';
export const metadata={title:'Mi cuenta y administración · Statlane',robots:{index:false,follow:false}};
export default async function Account(){
 const user=await requireChatGPTUser('/cuenta'),admin=isAccountAdmin(user.userId);
 const [profile,usage,commercial,codes,membership]=await Promise.all([
  profileFor(user),accountPlan(),admin?readCommercialSettings():null,admin?listCodes():[],
  admin?null:database.prepare('select payload from provider_cache where key=?').bind('pm:membership:'+user.userId).first<{payload:string}>()
 ]);
 let stored:unknown=null;
 if(membership)try{stored=JSON.parse(membership.payload);}catch{}
 return <AccountView legalReady={legalProfile().complete} admin={admin} profile={profile} usage={usage} commercial={commercial} codes={codes} membership={stored}/>;
}
