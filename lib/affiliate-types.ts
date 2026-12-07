import {z} from 'zod';
export const AFFILIATE_RATE=70;
export const REFERRAL_DAYS=30;
export const COMMISSION_HOLD_DAYS=30;
export const REFERRAL_COOKIE='sl_referral';
export const affiliateTerms='70% del importe neto del primer pago. Neto = importe cobrado después de descuentos, menos impuestos, comisiones de cobro y reembolsos. Las renovaciones no generan comisión.';
export class AffiliateError extends Error {constructor(public status:number,message:string){super(message);}}
export function affiliateCode(value:unknown){const code=z.string().trim().toUpperCase().min(3).max(24).parse(value);if(!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(code)||/^(PM-|ADMIN|STATLANE|PRO$|ELITE$|FREE$)/.test(code))throw new AffiliateError(400,'Usá entre 3 y 24 letras, números o guiones. Ese nombre debe estar disponible.');return code;}
export function splitAffiliate(cents:number){if(!Number.isSafeInteger(cents)||cents<0)throw new AffiliateError(400,'Importe no válido.');const affiliate=Math.floor(cents*70/100);return {affiliate,platform:cents-affiliate};}
export const money=(cents:number)=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'USD'}).format(cents/100);
export type Affiliate={id:string;code:string;name:string;status:'pending'|'active'|'paused';createdAt:string;updatedAt:string};
export type AffiliateTotals={referrals:number;customers:number;net:number;earned:number;pending:number;available:number;paid:number;platform:number};
export type AffiliatePayment={id:string;reference:string;plan:'pro'|'elite';paidAt:string;collected:number;costs:number;refunded:number;net:number;commission:number;availableAt:string;first:boolean};
export type AffiliatePayout={id:string;cents:number;reference:string;createdAt:string};
export type AffiliateDashboard={affiliate:Affiliate|null;totals:AffiliateTotals;payments:AffiliatePayment[];payouts:AffiliatePayout[];attribution:{code:string;name:string}|null};
export type AffiliateAdmin={partners:Array<Affiliate&{totals:AffiliateTotals}>;totals:AffiliateTotals;referrals:Array<{id:string;code:string;createdAt:string;expiresAt:string;converted:boolean}>;payments:Array<AffiliatePayment&{code:string}>;payouts:Array<AffiliatePayout&{code:string}>};
export const emptyAffiliateTotals=():AffiliateTotals=>({referrals:0,customers:0,net:0,earned:0,pending:0,available:0,paid:0,platform:0});
const cents=z.number().int().min(0).max(10000000),reference=z.string().trim().min(3).max(120).regex(/^[a-zA-Z0-9._:/-]+$/),id=z.string().min(1).max(128),instant=z.iso.datetime({offset:true});
export const affiliateAdminAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('status'),id,status:z.enum(['active','paused'])}).strict(),
 z.object({action:z.literal('payment'),userId:id,reference,plan:z.enum(['pro','elite']),collected:cents.min(1),tax:cents,fees:cents,paidAt:instant,confirmed:z.literal(true)}).strict(),
 z.object({action:z.literal('refund'),paymentId:id,reference,cents:cents.min(1),taxRecovered:cents,feesRecovered:cents,confirmed:z.literal(true)}).strict(),
 z.object({action:z.literal('payout'),id,cents:cents.min(1),reference,confirmed:z.literal(true)}).strict()
]);
export type AffiliateAdminAction=z.infer<typeof affiliateAdminAction>;

export function canCaptureReferral(request:Request){const mode=request.headers.get('sec-fetch-mode'),destination=request.headers.get('sec-fetch-dest');return !request.headers.has('next-router-prefetch')&&!/prefetch/i.test(request.headers.get('purpose')??'')&&((!mode&&!destination)||(mode==='navigate'&&destination==='document'));}
