import type {Presentation} from './presentation';
export type VisualPreferences=Pick<Presentation,'density'|'text'|'palette'>;
export function visualPatch(raw:unknown):Partial<VisualPreferences>|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const values:Record<string,readonly string[]>={density:['comfortable','compact'],text:['normal','large'],palette:['standard','accessible']};
 const entries=Object.entries(raw);if(!entries.length||entries.length>3||entries.some(([key,value])=>!Object.hasOwn(values,key)||typeof value!=='string'||!values[key].includes(value)))return null;
 return Object.fromEntries(entries) as Partial<VisualPreferences>;
}
export type StoredDraft={text:string;at:number};
export function readDraft(raw:string|null,max:number,now=Date.now()):StoredDraft|null{
 try{const d=JSON.parse(raw??'null');return d&&typeof d.text==='string'&&d.text.length<=max&&Number.isFinite(d.at)&&d.at<=now+60000&&now-d.at<7*86400000?{text:d.text,at:d.at}:null;}catch{return null;}
}
export function selectionFingerprint(raw:string){let hash=2166136261;for(let i=0;i<raw.length;i++){hash^=raw.charCodeAt(i);hash=Math.imul(hash,16777619);}return raw.length.toString(36)+':'+(hash>>>0).toString(36);}
export function queuedVisualPatch(raw:string|null,now=Date.now()){
 try{const data=JSON.parse(raw??'null');return data&&Number.isFinite(data.at)&&data.at<=now+60000&&now-data.at<7*86400000?visualPatch(data.patch):null;}catch{return null;}
}
