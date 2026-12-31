import {z} from 'zod';
import type {NotebookPick} from './notebook';
export const readingKey=z.string().regex(/^\d{10}:\d{1,10}:(points|rebounds|assists|threes)(:(over|under):\d{1,3}\.\d)?$/);
export const readingRules=z.object({minMinutes:z.number().finite().min(1).max(48).nullable(),availability:z.boolean()}).strict();
export const readingRuleAction=z.object({key:readingKey,revision:z.number().int().min(0).max(100000),rules:readingRules}).strict();
export type ReadingRules=z.infer<typeof readingRules>;
export type ReadingObservation={participation?:'played'|'dnp'|'unknown';at:string;sourceAt:string|null;phase:'scheduled'|'live'|'final'|'review';verified:boolean;value:number|null;minutes:number|null;attempts:number|null;threeAttempts:number|null;projection:number|null;projectedMinutes:number|null;availability:string|null;availabilityKnown:boolean};
export type ReadingJournal={revision:number;rules:ReadingRules;ruleHistory:{at:string;rules:ReadingRules}[];events:ReadingObservation[];compacted?:boolean};
export const emptyJournal=():ReadingJournal=>({revision:0,rules:{minMinutes:null,availability:true},ruleHistory:[],events:[]});
export function observationSignature(event:ReadingObservation){const {at,sourceAt,...data}=event;void at;void sourceAt;return JSON.stringify(data);}
export function compactReadingEvents(events:ReadingObservation[]){if(events.length<=120)return events;const older=events.slice(0,-60),stride=Math.ceil(older.length/60);return [...older.filter((_,i)=>i%stride===0).slice(0,60),...events.slice(-60)];}
export function reviewReading(pick:NotebookPick,rules:ReadingRules,event:ReadingObservation|null){
 if(!event||!event.verified)return {state:'unknown' as const,reasons:['Falta una comprobación vigente.']};
 const reasons:string[]=[];let unknown=false;
 if(rules.minMinutes!==null){const minutes=event.phase==='scheduled'?event.projectedMinutes:event.phase==='final'?event.minutes:null;if(minutes===null)unknown=true;else if(minutes<rules.minMinutes)reasons.push((event.phase==='final'?'Minutos finales':'Estimación de minutos')+' por debajo de '+rules.minMinutes+'.');}
 if(rules.availability){if(!event.availabilityKnown)unknown=true;else if((event.availability??'not-listed')!==(pick.availability?.status??'not-listed'))reasons.push('Cambió el estado publicado de disponibilidad.');}
 return {state:reasons.length?'review' as const:unknown?'unknown' as const:'unchanged' as const,reasons:reasons.length?reasons:unknown?['Hay condiciones pendientes de comprobar.']:['Sin cambios detectados en tus condiciones.']};
}
export function originalReadingTime(pick:NotebookPick,savedAt:string){return Number.isFinite(Date.parse(savedAt))&&Number.isFinite(Date.parse(pick.game.startsAt))&&Date.parse(savedAt)<Date.parse(pick.game.startsAt);}
