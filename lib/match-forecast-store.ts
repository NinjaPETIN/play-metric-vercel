import type {Client} from '@libsql/client';
import {forecastVersion,type MatchForecast,type ForecastMatch} from './match-forecast';
const prefix='sl:forecast:v1:';
const key=(season:number,m:Pick<ForecastMatch,'id'|'startsAt'>)=>prefix+forecastVersion+':'+season+':'+m.id+':'+Date.parse(m.startsAt??'');
export class MatchForecastStore{
 constructor(private db:Client){}
 async read(season:number,match:Pick<ForecastMatch,'id'|'home'|'away'|'startsAt'|'date'|'competition'>){const r=await this.db.execute({sql:'select payload from provider_cache where key=? and expires_at>?',args:[key(season,match),new Date().toISOString()]});if(!r.rows.length)return null;try{const f=JSON.parse(String(r.rows[0].payload)) as MatchForecast;return f.basis==='estimate'&&f.version===forecastVersion&&f.match.date===match.date&&f.match.competition===match.competition&&f.season===season&&f.match.id===match.id&&f.match.home===match.home&&f.match.away===match.away&&f.match.startsAt===match.startsAt&&f.capturedAt&&Date.parse(f.capturedAt)<Date.parse(match.startsAt??'')?f:null;}catch{return null;}}
 async previous(season:number,match:ForecastMatch){
  const start=prefix+forecastVersion+':'+season+':'+match.id+':';
  const r=await this.db.execute({sql:'select payload from provider_cache where key>=? and key<? and key<>? and expires_at>? order by expires_at desc limit 1',args:[start,start+'\uffff',key(season,match),new Date().toISOString()]});
  try{const f=r.rows.length?JSON.parse(String(r.rows[0].payload)) as MatchForecast:null;return f?.version===forecastVersion&&f.match.home===match.home&&f.match.away===match.away?f:null;}catch{return null;}
 }
 async capture(f:MatchForecast,ready:boolean,now=Date.now()){
  const start=Date.parse(f.match.startsAt??''),generated=Date.parse(f.generatedAt),source=Date.parse(f.sourceAt);
  if(!ready||f.version!==forecastVersion||f.basis!=='estimate'||!Number.isFinite(start)||start<=now||start>now+86400000||!Number.isFinite(generated)||generated>now+5000||now-generated>300000||!Number.isFinite(source)||source>now+5000||f.teams.some(t=>t.projection===null))return null;
  await this.db.execute({sql:'delete from provider_cache where key>=? and key<? and expires_at<?',args:[prefix,prefix+'\uffff',new Date(now).toISOString()]});
  const recorded={...f,capturedAt:new Date(now).toISOString()};
  await this.db.execute({sql:'insert into provider_cache(key,payload,expires_at) select ?,?,? where (select count(*) from provider_cache where key>=? and key<?)<1200 on conflict(key) do nothing',args:[key(f.season,f.match),JSON.stringify(recorded),new Date(now+120*86400000).toISOString(),prefix,prefix+'\uffff']});
  return this.read(f.season,f.match);
 }
 async recent(now=Date.now()){
  const r=await this.db.execute({sql:'select payload from provider_cache where key>=? and key<? and expires_at>? order by expires_at desc limit 60',args:[prefix,prefix+'\uffff',new Date(now).toISOString()]});
  return r.rows.flatMap(row=>{try{const f=JSON.parse(String(row.payload)) as MatchForecast;return f.version===forecastVersion&&f.match&&f.teams?.length===2?[f]:[];}catch{return [];}});
 }
}
