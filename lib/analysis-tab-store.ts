import {createHash} from 'node:crypto';
import {database} from './database-env';
import {readAnalysisTabs,type AnalysisTab} from './analysis-tabs';
const prefix=(user:string)=>'sl:analysis-tabs:'+createHash('sha256').update(user).digest('hex')+':';
export async function readCloudTabs(user:string,now=Date.now()){
 const key=prefix(user),rows=await database.prepare("select payload from provider_cache where key>=? and key<? and expires_at>? order by json_extract(payload,'$.createdAt'),key limit 8").bind(key,key+'\uffff',new Date(now).toISOString()).all<{payload:string}>();
 return rows.results.flatMap(row=>{try{const data=JSON.parse(row.payload);return readAnalysisTabs(JSON.stringify([data.tab]),now);}catch{return [];}});
}
export async function saveCloudTab(user:string,tab:AnalysisTab,now=Date.now()){
 const safe=readAnalysisTabs(JSON.stringify([{...tab,at:now}]),now)[0];if(!safe)throw Error('Análisis no válido');const key=prefix(user),at=new Date(now).toISOString();
 await database.prepare("insert into provider_cache(key,payload,expires_at) values(?,?,?) on conflict(key) do update set payload=json_set(excluded.payload,'$.createdAt',coalesce(json_extract(provider_cache.payload,'$.createdAt'),json_extract(excluded.payload,'$.createdAt'))),expires_at=excluded.expires_at").bind(key+safe.id,JSON.stringify({tab:safe,createdAt:at}),new Date(now+7*86400000).toISOString()).run();
 await database.prepare("delete from provider_cache where key>=? and key<? and key not in (select key from provider_cache where key>=? and key<? order by json_extract(payload,'$.tab.at') desc,key limit 8)").bind(key,key+'\uffff',key,key+'\uffff').run();return readCloudTabs(user,now);
}
export async function closeCloudTab(user:string,id:string){await database.prepare('delete from provider_cache where key=?').bind(prefix(user)+id).run();return readCloudTabs(user);}
