import {z} from 'zod';
import {priceAfterDiscount} from './plan-catalog';
const instant=z.iso.datetime({offset:true});
export const commercialSchema=z.object({holiday:z.enum(['auto','on','off']),promotion:z.object({enabled:z.boolean(),percent:z.number().int().min(0).max(80),title:z.string().trim().max(70),message:z.string().trim().max(180),startsAt:instant.nullable(),endsAt:instant.nullable()}).strict()}).strict();
export type CommercialSettings=z.infer<typeof commercialSchema>;
export type CommercialRecord=CommercialSettings&{revision:string};
export const defaultCommercial:CommercialRecord={revision:'initial',holiday:'auto',promotion:{enabled:false,percent:0,title:'Un beneficio para tu próxima lectura',message:'',startsAt:null,endsAt:null}};
export type PublicCommercial={promotion:(CommercialSettings['promotion']&{id:string})|null;holiday:boolean};
export function validateCommercial(value:unknown,now=Date.now()):CommercialSettings{
 const config=commercialSchema.parse(value),p=config.promotion;
 if(p.enabled){if(p.percent<1||!p.title)throw Error('Indicá el porcentaje y el título de la promoción.');if(!p.endsAt||Date.parse(p.endsAt)<=now)throw Error('La promoción debe tener un vencimiento futuro.');const start=p.startsAt?Date.parse(p.startsAt):now;if(Date.parse(p.endsAt)<=start||Date.parse(p.endsAt)-start>90*86400000)throw Error('La promoción debe durar entre un momento y 90 días.');}
 return config;
}
export function christmasSeason(now=Date.now()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',month:'2-digit',day:'2-digit'}).formatToParts(now),month=Number(parts.find(p=>p.type==='month')?.value),day=Number(parts.find(p=>p.type==='day')?.value);return month===12||month===1&&day<=6;}
export function promotionActive(p:CommercialSettings['promotion'],now=Date.now()){return p.enabled&&p.percent>=1&&p.percent<=80&&!!p.endsAt&&Date.parse(p.endsAt)>now&&(!p.startsAt||Date.parse(p.startsAt)<=now);}
export function publicCommercial(config:CommercialRecord,now=Date.now()):PublicCommercial{return {promotion:promotionActive(config.promotion,now)?{...config.promotion,id:promotionId(config.promotion)}:null,holiday:config.holiday==='on'||config.holiday==='auto'&&christmasSeason(now)};}
export function promotionPrice(cents:number,p:PublicCommercial['promotion'],now=Date.now()){return p&&promotionActive(p,now)?priceAfterDiscount(cents,p.percent):cents;}

function promotionId(p:CommercialSettings['promotion']){const source=JSON.stringify(p);let hash=2166136261;for(let i=0;i<source.length;i++)hash=Math.imul(hash^source.charCodeAt(i),16777619);return (hash>>>0).toString(16);}
