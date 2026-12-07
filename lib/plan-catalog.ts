export type PlanTier='free'|'pro'|'elite';
export const paidPlans={pro:{name:'Pro',cents:499},elite:{name:'Elite',cents:999}} as const;
export function accountTier(account:{plan:'free'|'pro';tier?:PlanTier}):PlanTier{return account.tier??account.plan;}
export function tierLimits(tier:PlanTier){return tier==='elite'?{tabs:24,days:30}:{tabs:8,days:7};}
export function membershipTier(value:unknown,now=Date.now()):PlanTier{
 if(!value||typeof value!=='object')return 'free';const m=value as Record<string,unknown>;
 const active=m.permanent===true||typeof m.expiresAt==='string'&&Date.parse(m.expiresAt)>now;
 if(active&&(m.plan==='pro'||m.plan==='elite'))return m.plan;
 const fallback=m.fallback;if(m.plan==='elite'&&fallback&&typeof fallback==='object'){const p=fallback as Record<string,unknown>;if(p.plan==='pro'&&p.permanent===true)return 'pro';}
 return 'free';
}
export function priceAfterDiscount(cents:number,percent:number){return Math.round(cents*(100-percent)/100);}
export function usd(cents:number){return new Intl.NumberFormat('es-AR',{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2}).format(cents/100);}

export function membershipDetails(value:unknown,now=Date.now()){const tier=membershipTier(value,now);if(tier==='free')return {tier,permanent:false,expiresAt:null};const m=value as Record<string,unknown>;if(tier==='pro'&&m.plan==='elite')return {tier,permanent:true,expiresAt:null};return {tier,permanent:m.permanent===true,expiresAt:typeof m.expiresAt==='string'?m.expiresAt:null};}
