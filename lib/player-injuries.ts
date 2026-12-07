import {z} from 'zod';
import {nbaPlayerId} from './player-identity';
const clean=z.string().trim().max(1500);
const entry=z.object({athlete:z.object({displayName:clean,team:z.object({abbreviation:z.string().max(5)}).optional()}),status:clean,date:clean,shortComment:clean.nullish(),details:z.object({type:clean.nullish(),detail:clean.nullish(),side:clean.nullish(),returnDate:z.string().date().nullish()}).nullish()});
export type PlayerInjury={playerId:string;name:string;team:string|null;status:string;reason:string;reportedAt:string;returnDate:string|null;note:string};
const words:Record<string,string>={Ankle:'Tobillo',Knee:'Rodilla',Foot:'Pie',Toe:'Dedo del pie',Back:'Espalda',Shoulder:'Hombro',Hamstring:'Isquiotibiales',Calf:'Pantorrilla',Hip:'Cadera',Wrist:'Muñeca',Hand:'Mano',Thumb:'Pulgar',Finger:'Dedo',Achilles:'Tendón de Aquiles',Groin:'Ingle',Elbow:'Codo',Neck:'Cuello',Illness:'Enfermedad',Concussion:'Conmoción',Left:'izquierdo',Right:'derecho',Soreness:'molestias',Sprain:'esguince',Strain:'distensión',Bruise:'contusión',Surgery:'cirugía'};
const statuses:Record<string,string>={Out:'Fuera','Day-To-Day':'Día a día',Doubtful:'En duda',Questionable:'En duda',Probable:'Probable','Injured Reserve':'Fuera'};
export function normalizePlayerInjuries(raw:unknown,now=Date.now()):PlayerInjury[]{
 const parsed=z.object({injuries:z.array(z.object({injuries:z.array(z.unknown()).max(40)})).max(35)}).parse(raw),found=new Map<string,PlayerInjury>();
 for(const group of parsed.injuries)for(const row of group.injuries){const result=entry.safeParse(row);if(!result.success)continue;const r=result.data,id=nbaPlayerId(r.athlete.displayName),at=Date.parse(r.date);if(/^(rest|personal|not injury.related|suspension)$/i.test(r.details?.type??''))continue;if(!id||!Number.isFinite(at)||at>now+300000||!Object.hasOwn(statuses,r.status))continue;
 const details=[r.details?.type,r.details?.side,r.details?.detail].filter((s):s is string=>!!s).map(s=>words[s]??s).join(' · ');
 const value:PlayerInjury={playerId:id,name:r.athlete.displayName,team:r.athlete.team?.abbreviation??null,status:statuses[r.status],reason:details||'Motivo no publicado',reportedAt:new Date(at).toISOString(),returnDate:r.details?.returnDate??null,note:r.shortComment??''};
 if(!found.has(id)||found.get(id)!.reportedAt<value.reportedAt)found.set(id,value);
 }return [...found.values()];
}
export function returnEstimate(date:string|null,now=Date.now()){
 if(!date)return 'Plazo de regreso no publicado';const today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'});if(date<today)return 'La fecha estimada publicada ya pasó; regreso sin confirmar';
 const days=Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000);
 return new Date(date+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'})+(days===0?' · hoy':` · en ${days} ${days===1?'día':'días'}`)+' (estimado)';
}
