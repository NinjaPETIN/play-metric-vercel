import type {CalendarGame} from './calendar-live';
export const scheduleSections=[{key:'live',label:'En vivo'},{key:'scheduled',label:'Próximos'},{key:'stale',label:'Marcadores en actualización'},{key:'final',label:'Finalizados'}] as const;
export function scheduleSection(game:CalendarGame){return game.status===3?'final':game.status===2?(game.live?.state==='live'&&!game.live.stale?'live':'stale'):'scheduled';}
export function calendarGameStatus(game:CalendarGame){
 if(game.status===3)return 'Final';
 if(game.live&&['postponed','canceled','delayed'].includes(game.live.state))return game.live.detail+(game.live.stale?' · Sin actualizar':'');
 if(game.status===2)return game.live?.state==='live'&&!game.live.stale?game.live.detail:'Marcador sin actualizar';
 return game.startsAt?new Date(game.startsAt).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Argentina/Buenos_Aires'}):'Horario a confirmar';
}
const argentinaDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'});
export const calendarLocalDay=(at:number|string)=>argentinaDay.format(new Date(at));
export const calendarGameDay=(game:Pick<CalendarGame,'startsAt'|'date'>)=>game.startsAt?calendarLocalDay(game.startsAt):game.date;
export const validCalendarDay=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export function calendarDayOffset(day:string,today:string){return validCalendarDay(day)&&validCalendarDay(today)?Math.round((Date.parse(day)-Date.parse(today))/86400000):0;}
export function calendarDates(day:string,games:Pick<CalendarGame,'startsAt'|'date'>[]){
 if(!validCalendarDay(day))return [];
 const counts=new Map<string,number>();for(const game of games){const date=calendarGameDay(game);counts.set(date,(counts.get(date)??0)+1);}
 return Array.from({length:7},(_,i)=>{const date=new Date(Date.parse(day)+(i-3)*86400000).toISOString().slice(0,10);return {day:date,count:counts.get(date)??0};});
}
export function calendarConnection(fetchedAt:string|null|undefined,status:string|undefined,failed:boolean,now:number){
 const at=Date.parse(fetchedAt??''),valid=Number.isFinite(at)&&at<=now+5000;
 return {state:failed?'reconnecting':!valid?'connecting':status!=='ready'||now-at>90000?'stale':'ready',label:failed?'Reconectando':!valid?'Conectando':status!=='ready'||now-at>90000?'Sin actualizar':'Actualizado',at:valid?fetchedAt!:null};
}
export type CalendarView={mode:string;competition:string;query:string;favoriteFirst?:boolean;day:string;selected:string|null;scroll:number;anchor:string|null;offset:number;at:number};
export function readCalendarView(raw:string|null,now=Date.now()):CalendarView|null{
 try{const v=JSON.parse(raw??'null');if(!v||!['today','week','live','finished','favorites'].includes(v.mode)||!['all','regular','preseason','playoffs'].includes(v.competition)||typeof v.query!=='string'||!validCalendarDay(v.day)||Math.abs(calendarDayOffset(v.day,calendarLocalDay(now)))>365||!Number.isFinite(v.at)||v.at>now+60000||now-v.at>86400000)return null;
 const id=(s:unknown):s is string=>typeof s==='string'&&/^(?:\d{10}|espn-\d{1,12})$/.test(s);
 return {mode:v.mode,competition:v.competition,query:v.query.slice(0,80),favoriteFirst:v.favoriteFirst!==false,day:v.day,selected:id(v.selected)?v.selected:null,scroll:Number.isFinite(v.scroll)?Math.max(0,Math.min(1e6,v.scroll)):0,anchor:id(v.anchor)?v.anchor:null,offset:Number.isFinite(v.offset)?Math.max(-1e6,Math.min(1e6,v.offset)):0,at:v.at};
 }catch{return null;}
}
