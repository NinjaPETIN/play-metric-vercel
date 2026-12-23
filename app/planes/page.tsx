import {publicMetadata} from '../../lib/site-metadata';
import {cookies} from 'next/headers';
import {REFERRAL_COOKIE} from '../../lib/affiliate-types';
import {AffiliateStore} from '../../lib/affiliate-store';
import {getChatGPTUser} from '../chatgpt-auth';
import {accountPlan,isAccountAdmin} from '../../lib/account-plan';
import {accountTier} from '../../lib/plan-catalog';
import {readCommercialSettings} from '../../lib/commercial-store';
import {publicCommercial} from '../../lib/commercial-settings';
import PlansContent from '../../components/plans-content';
export const dynamic='force-dynamic';
export const metadata=publicMetadata('/planes','Planes Pro y Elite | Statlane','Compará Gratis, Pro y Elite: beneficios y precios mensuales en USD. Activación mediante código, sin cobros automáticos.');
export default async function Plans(){const user=await getChatGPTUser(),usage=user?await accountPlan():null,code=(await cookies()).get(REFERRAL_COOKIE)?.value,referral=code?await new AffiliateStore().lookup(code).catch(()=>null):null;return <>{referral&&<aside className="affiliate-referral-notice" aria-label="Código de referido"><strong>Referido por {referral.name} · {referral.code}</strong><small>El tipster puede recibir el 70% del neto de tu primer pago. Tu precio no cambia. {user?'Podés revisar la asociación en tu panel de afiliados.':'Iniciá sesión para asociar el referido.'}</small></aside>}<PlansContent tier={usage?accountTier(usage):'free'} authenticated={!!user} admin={!!user&&isAccountAdmin(user.userId)} commercial={publicCommercial(await readCommercialSettings())}/></>;}
