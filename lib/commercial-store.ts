import {cache} from 'react';
import {database} from './database-env';
import {defaultCommercial,commercialSchema,validateCommercial,type CommercialRecord} from './commercial-settings';
export const commercialKey='sl:commercial:v1';
export const readCommercialSettings=cache(async():Promise<CommercialRecord>=>{try{const row=await database.prepare('select payload from provider_cache where key=?').bind(commercialKey).first<{payload:string}>();if(!row)return defaultCommercial;const raw=JSON.parse(row.payload),config=commercialSchema.parse({holiday:raw.holiday,promotion:raw.promotion});return {...config,revision:typeof raw.revision==='string'?raw.revision:'initial'};}catch{return defaultCommercial;}});
export async function saveCommercialSettings(value:unknown,expected:string,now=Date.now()){
 let config;try{config=validateCommercial(value,now);}catch(error){throw Object.assign(error instanceof Error?error:Error('Configuración no válida.'),{status:400});}const record={...config,revision:crypto.randomUUID()};
 const row=await database.prepare("insert into provider_cache(key,payload,expires_at) select ?,?,'2100-01-01T00:00:00Z' where ?='initial' or exists(select 1 from provider_cache where key=?) on conflict(key) do update set payload=excluded.payload where json_extract(provider_cache.payload,'$.revision')=? returning payload").bind(commercialKey,JSON.stringify(record),expected,commercialKey,expected).first<{payload:string}>();
 if(!row)throw Object.assign(Error('La configuración cambió en otra pestaña. Recargá antes de guardar.'),{status:409});return JSON.parse(row.payload) as CommercialRecord;
}
