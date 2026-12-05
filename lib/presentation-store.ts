import {database} from './database-env';
import {readPresentation} from './presentation';
import type {VisualPreferences} from './experience-continuity';
const key=(id:string)=>'sl:workspace:presentation:'+id;
export async function readVisualPreferences(id:string):Promise<VisualPreferences|null>{const row=await database.prepare('select payload from provider_cache where key=?').bind(key(id)).first<{payload:string}>();if(!row)return null;const {density,text,palette}=readPresentation(row.payload);return {density,text,palette};}
export async function saveVisualPreferences(id:string,patch:Partial<VisualPreferences>){await database.prepare("insert into provider_cache(key,payload,expires_at) values(?,?,?) on conflict(key) do update set payload=json_patch(provider_cache.payload,excluded.payload)").bind(key(id),JSON.stringify(patch),'2100-01-01T00:00:00Z').run();return readVisualPreferences(id);}
