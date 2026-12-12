import {splitAffiliate,type AffiliatePayment} from './affiliate-types';
import {paidPlans} from './plan-catalog';

export function affiliateEstimate(plan:'pro'|'elite',customers:number,discount:number,costs:number){
 const count=Math.max(0,Math.min(10000,Math.floor(Number.isFinite(customers)?customers:0)));
 const percent=Math.max(0,Math.min(80,Number.isFinite(discount)?discount:0));
 const cost=Math.max(0,Math.round(Number.isFinite(costs)?costs:0));
 const collected=Math.round(paidPlans[plan].cents*(100-percent)/100);
 const net=Math.max(0,collected-cost),share=splitAffiliate(net);
 return {count,collected,net,perCustomer:share.affiliate,total:share.affiliate*count,platform:share.platform*count};
}
export function affiliateMonths(rows:AffiliatePayment[],now=new Date()){
 const local=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit'}).formatToParts(now);
 const year=Number(local.find(p=>p.type==='year')?.value),month=Number(local.find(p=>p.type==='month')?.value)-1;
 const buckets=Array.from({length:6},(_,i)=>{const d=new Date(Date.UTC(year,month-5+i,15));return {key:d.toISOString().slice(0,7),label:d.toLocaleDateString('es-AR',{month:'short',year:'2-digit',timeZone:'UTC'}),commission:0,customers:0};});
 for(const row of rows){const time=new Date(row.paidAt);if(!Number.isFinite(time.getTime())||time>now)continue;
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit'}).formatToParts(time);
 const key=parts.find(p=>p.type==='year')?.value+'-'+parts.find(p=>p.type==='month')?.value;
 const bucket=buckets.find(b=>b.key===key);if(bucket){bucket.commission+=row.commission;if(row.first)bucket.customers++;}}
 return buckets;
}
export function affiliateCsv(rows:AffiliatePayment[]){
 const cell=(v:unknown)=>'"'+String(v).replace(/^[=+@-]/,"'"+'$&').replaceAll('"','""')+'"';
 return '\uFEFF'+[['Fecha','Plan','Tipo','Cobrado USD','Neto USD','Comisión USD'],...rows.map(p=>[p.paidAt,p.plan,p.first?'Primer pago':'Renovación',(p.collected/100).toFixed(2),(p.net/100).toFixed(2),(p.commission/100).toFixed(2)])].map(r=>r.map(cell).join(';')).join('\r\n');
}
