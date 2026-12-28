import type {Player} from './data';
import type {DeskSummary} from './research-store';
import type {PlayerInjury} from './player-injuries';
import {researchPath} from './editorial-research';
import {selectionFingerprint} from './experience-continuity';
export type HomeVisit={at:number;season:number;players:Record<string,{last:string|null;status?:{label:string;at:number}}>;boards:Record<string,string>};
const id=/^\d{1,10}$/,date=/^20\d{2}-\d{2}-\d{2}$/;
export function parseHomeVisit(raw:string|null,now:number):HomeVisit|null{
 try{const v=JSON.parse(raw??'null');if(!v||!Number.isFinite(v.at)||v.at>now+60000||now-v.at>=30*86400000||!Number.isInteger(v.season)||v.season<2000||v.season>2100||!v.players||Array.isArray(v.players)||typeof v.players!=='object'||!v.boards||Array.isArray(v.boards)||typeof v.boards!=='object'||Object.keys(v.players).length>64||Object.keys(v.boards).length>24)return null;
 if(Object.entries(v.players).some(([key,p])=>{const row=p as HomeVisit['players'][string];return !id.test(key)||!row||row.last!==null&&(typeof row.last!=='string'||!date.test(row.last))||row.status&&(!Number.isFinite(row.status.at)||row.status.at>now+300000||typeof row.status.label!=='string'||!row.status.label||row.status.label.length>40);})||Object.entries(v.boards).some(([key,value])=>!(/^[a-f0-9-]{36}$/i.test(key))||typeof value!=='string'||value.length>100))return null;return v;
 }catch{return null;}
}
export function createHomeVisit(players:Player[],rows:DeskSummary[],tracked:string[],injuries:PlayerInjury[],season:number,now:number):HomeVisit{
 return {at:now,season,players:Object.fromEntries([...new Set(tracked)].slice(0,64).flatMap(key=>{const player=players.find(p=>p.id===key);if(!player||!id.test(key))return [];const injury=injuries.find(p=>p.playerId===key&&(!p.team||p.team===(player.currentTeam??player.team))),at=injury?Date.parse(injury.reportedAt):NaN;return [[key,{last:player.catalogStats?.points?.lastGameDate??null,...(injury&&Number.isFinite(at)&&at<=now+300000?{status:{label:injury.status.slice(0,40),at}}:{})}]];})),boards:Object.fromEntries(rows.slice(0,24).map(row=>[row.id,selectionFingerprint(researchPath(row.selection))]))};
}
export function homeVisitChanges(previous:HomeVisit|null,current:HomeVisit,players:Player[],rows:DeskSummary[]){
 if(!previous||previous.season!==current.season)return [];
 const updates:{id:string;name:string;detail:string;href:string}[]=[];
 for(const [key,row]of Object.entries(current.players)){const before=previous.players[key],player=players.find(p=>p.id===key);if(!before||!player)continue;const href='/mesa?players='+key+'&stat=points&last=10&season='+current.season;
 if(before.last&&row.last&&row.last>before.last)updates.push({id:'game:'+key,name:player.name,detail:'Partido del '+new Date(row.last+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short',timeZone:'UTC'})+' incorporado',href});
 if(row.status&&((before.status&&before.status.label!==row.status.label&&row.status.at>=before.status.at)||!before.status&&row.status.at>previous.at))updates.push({id:'status:'+key,name:player.name,detail:before.status?before.status.label+' → '+row.status.label:'Nuevo reporte: '+row.status.label,href});
 }
 for(const row of rows){const before=previous.boards[row.id],next=current.boards[row.id];if(next&&(before&&before!==next||!before&&Date.parse(row.createdAt)>previous.at))updates.push({id:'board:'+row.id,name:players.find(p=>p.id===row.selection.players[0])?.name??'Análisis guardado',detail:before?'Selección guardada actualizada':'Nuevo análisis guardado',href:researchPath(row.selection)+'&board='+row.id});}
 return updates;
}
