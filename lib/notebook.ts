import type {Player} from './data';
import type {CalendarGame} from './calendar-live';
import type {DefenseRank} from './team-defense';
import type {PlayerInjury} from './player-injuries';
import type {Game} from './analytics';
import type {TeamGame} from './nba-snapshot';

export const notebookMarkets = ['points','rebounds','assists','threes'] as const;
export type NotebookMarket = typeof notebookMarkets[number];
export const notebookLabels:Record<NotebookMarket,string> = {points:'Puntos',rebounds:'Rebotes',assists:'Asistencias',threes:'Triples'};
export const notebookVersion = 'libreta-v1';
export type NotebookPick = {
 id:string; version:string; player:{id:string;name:string;team:string};
 game:{id:string;home:string;away:string;date:string;startsAt:string};
 market:NotebookMarket; side:'over'|'under'; line:number; projection:number;
 range:[number,number]; average:number; hits:number; n:number; minutes:number;
 recent:{value:number;date:string;opponent:string;fieldGoalsAttempted?:number;threeAttempts?:number}[]; notes:string[]; caution:string;
 defense:{rank:number;teams:number;games:number;average:number}|null;
 generatedAt:string; sourceAt:string; season:number;
 reference?:'statlane'|'custom'; referenceLine?:number;
 injuriesAt?:string|null; availability?:Pick<PlayerInjury,'status'|'reason'|'reportedAt'>|null;
};
export type NotebookResult = {status:'scheduled'|'live'|'awaiting'|'won'|'lost'|'push'|'void';value:number|null;reason?:string};
export type NotebookSaved = {readingReview?:{state:'unknown'|'review'|'unchanged';reasons:string[]};key?:string;pinned?:boolean;verification?:'ready'|'unverified';pick:NotebookPick;savedAt:string;result:NotebookResult;changes?:string[];current?:{projection:number;startsAt:string}|null};
const mean = (values:number[]) => values.reduce((sum,n)=>sum+n,0)/values.length;
const clamp = (n:number,min:number,max:number) => Math.max(min,Math.min(max,n));
const round = (n:number) => Math.round(n*10)/10;
export const notebookDay = (at:number|string) => new Date(at).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'});
export const notebookKey = (game:string,player:string,market:NotebookMarket) => `${game}:${player}:${market}`;
export const notebookSelectionKey = (pick:NotebookPick) => `${pick.id}:${pick.side}:${pick.line.toFixed(1)}`;
export function withNotebookReference(pick:NotebookPick,line:number,side:'over'|'under'):NotebookPick{
 if(!Number.isFinite(line)||line<.5||line>200||!Number.isInteger(line*2)||!['over','under'].includes(side))throw Error('Referencia no válida. Usá pasos de 0,5 entre 0,5 y 200.');
 return {...pick,line,side,hits:pick.recent.filter(g=>side==='over'?g.value>line:g.value<line).length,reference:line===pick.line&&side===pick.side?(pick.reference??'statlane'):'custom',referenceLine:pick.referenceLine??pick.line};
}
export function notebookAnalysis(pick:NotebookPick){const from=pick.recent?.[0]?.date,to=pick.recent?.at(-1)?.date;return '/mesa?'+new URLSearchParams({players:pick.player.id,stat:pick.market,last:'10',line:String(pick.line),side:pick.side,season:String(pick.season),competition:'regular',...(from&&to?{from,to}:{})});}
export function notebookGameTeam(game:Game,fixture:{home:string;away:string}){
 return game.team??(game.opponent===fixture.home?fixture.away:game.opponent===fixture.away?fixture.home:undefined);
}

// Used unchanged by live estimates and chronological evaluation.
export function notebookEstimate(history:Game[],market:NotebookMarket,opponent:string,defense:Record<string,DefenseRank[]>={}){
 const sample=history.slice(0,10),five=sample.slice(0,5);
 if(sample.length<8||history.some(g=>!Number.isFinite(g[market])||g[market]<0))return null;
 const minutes=clamp(mean(five.map(g=>g.minutes))*.6+mean(sample.map(g=>g.minutes))*.4,0,42);
 if(minutes<15)return null;
 const perMinute=(games:Game[])=>games.reduce((sum,g)=>sum+g[market],0)/games.reduce((sum,g)=>sum+g.minutes,0);
 const base=(perMinute(five)*.3+perMinute(sample)*.5+perMinute(history)*.2)*minutes;
 const rivals=Object.values(defense).flatMap(ranks=>ranks.filter(r=>r.metric===market&&r.games>=5&&r.teams>=10&&Number.isFinite(r.average)&&r.average>0));
 const rank=rivals.length>=10?defense[opponent]?.find(r=>r.metric===market&&r.games>=5&&r.teams>=10):undefined;
 const factor=rank?clamp(rank.average/mean(rivals.map(r=>r.average)),.94,1.06):1;
 const projection=round(base*factor),average=mean(sample.map(g=>g[market]));
 const spread=Math.sqrt(mean(sample.map(g=>(g[market]-average)**2)));
 return {projection,average,spread,minutes,rank,sample,five};
}

// Transparent baseline, not a trained probability model. All inputs precede tip-off.
export function buildNotebook({players,games,defense={},injuries=null,now=Date.now(),sourceAt,season}:{players:Player[];games:CalendarGame[];defense?:Record<string,DefenseRank[]>;injuries?:PlayerInjury[]|null;now?:number;sourceAt:string;season:number}){
 const rows:{pick:NotebookPick;score:number}[]=[];
 const upcoming=games.filter(g=>g.status===1&&g.competition==='regular'&&g.startsAt&&Date.parse(g.startsAt)>now&&Date.parse(g.startsAt)<now+7*86400000);
 for(const game of upcoming)for(const player of players){
  const team=player.currentTeam??player.team;
  if(![game.home,game.away].includes(team))continue;
  const injury=injuries?.find(row=>row.playerId===player.id);
  if(injury?.status==='Fuera')continue;
  const history=player.games.filter(g=>g.played&&Number.isFinite(g.minutes)&&g.minutes>0&&g.date<game.date&&g.gameId!==game.id).sort((a,b)=>b.date.localeCompare(a.date));
  const sample=history.slice(0,10),five=sample.slice(0,5);
  if(sample.length<8||Date.parse(game.date)-Date.parse(sample[0].date)>14*86400000)continue;
  const minutes=clamp(mean(five.map(g=>g.minutes))*.6+mean(sample.map(g=>g.minutes))*.4,0,42);
  if(minutes<15)continue;
  const opponent=game.home===team?game.away:game.home;
  for(const market of notebookMarkets){
   const estimate=notebookEstimate(history,market,opponent,defense);
   if(!estimate)continue;
   const line=player.lines[market];
   if(!Number.isFinite(line)||line<.5)continue;
   const {rank,projection,average,spread}=estimate;
   const side=projection>=line?'over':'under',hits=sample.filter(g=>side==='over'?g[market]>line:g[market]<line).length;
   const edge=Math.abs(projection-line)/Math.max(spread,market==='points'?4:1);
   if(edge<.12||hits/sample.length<.5)continue;
   const recent=sample.map(g=>({value:g[market],date:g.date,opponent:g.opponent,fieldGoalsAttempted:g.fieldGoalsAttempted,threeAttempts:g.threeAttempts})).reverse();
   const notes=[`Media L5: ${round(mean(five.map(g=>g[market]))).toLocaleString('es-AR')} · L10: ${round(average).toLocaleString('es-AR')} ${notebookLabels[market].toLowerCase()}.`,rank?`El rival permite ${round(rank.average).toLocaleString('es-AR')} ${notebookLabels[market].toLowerCase()} por partido al equipo completo (${rank.rank} de ${rank.teams}, de menor a mayor).`:`Sin cobertura defensiva suficiente para ajustar este cruce.`];
   rows.push({score:edge*Math.min(1,minutes/30),pick:{id:notebookKey(game.id,player.id,market),version:notebookVersion,player:{id:player.id,name:player.name,team},game:{id:game.id,home:game.home,away:game.away,date:game.date,startsAt:game.startsAt!},market,side,line,projection,range:[round(Math.max(0,projection-Math.max(spread,1))),round(projection+Math.max(spread,1))],average:round(average),hits,n:sample.length,minutes:round(minutes),recent,notes,caution:injury?`${injury.status}: ${injury.reason}. Revisar disponibilidad antes del partido.`:injuries===null?'Reporte de disponibilidad no disponible. Revisá el quinteto y los minutos previstos.':'Disponibilidad por confirmar. Revisá el quinteto y los minutos previstos.',availability:injury?{status:injury.status,reason:injury.reason,reportedAt:injury.reportedAt}:null,reference:'statlane',referenceLine:line,defense:rank?{rank:rank.rank,teams:rank.teams,games:rank.games,average:round(rank.average)}:null,generatedAt:new Date(now).toISOString(),sourceAt,season}});
  }
 }
 return rows.sort((a,b)=>b.score-a.score||a.pick.id.localeCompare(b.pick.id)).map(row=>row.pick);
}

export function settleNotebook(pick:NotebookPick,players:Player[],games:CalendarGame[],completed:TeamGame[]=[]):NotebookResult{
 const fixture=games.find(game=>game.id===pick.game.id&&game.home===pick.game.home&&game.away===pick.game.away);
 const confirmed=completed.some(game=>game.id===pick.game.id&&game.home===pick.game.home&&game.away===pick.game.away);
 if(!confirmed&&fixture?.status===1)return {status:'scheduled',value:null};
 if(!confirmed&&fixture?.status===2)return {status:'live',value:null};
 if(fixture?.status!==3&&!confirmed)return {status:'awaiting',value:null,reason:'Todavía no hay un final confirmado para este encuentro.'};
 const record=players.find(player=>player.id===pick.player.id)?.games.find(game=>game.gameId===pick.game.id&&notebookGameTeam(game,pick.game)===pick.player.team);
 if(!record)return {status:'awaiting',value:null,reason:'Falta la planilla individual del jugador para este partido.'};
 if(!record.played||record.minutes===0)return {status:'void',value:null};
 const actual=record[pick.market];
 if(!Number.isFinite(actual))return {status:'awaiting',value:null,reason:'La estadística de este partido todavía no está confirmada.'};
 return {status:actual===pick.line?'push':(pick.side==='over'?actual>pick.line:actual<pick.line)?'won':'lost',value:actual};
}

export function currentNotebookEstimate(pick:NotebookPick,player:Player|undefined,fixture:CalendarGame|undefined,defense:Record<string,DefenseRank[]>={}){
 if(!player||!fixture||player.id!==pick.player.id||fixture.id!==pick.game.id||fixture.status===3||fixture.home!==pick.game.home||fixture.away!==pick.game.away)return null;
 const history=player.games.filter(g=>g.played&&Number.isFinite(g.minutes)&&g.minutes>0&&g.date<fixture.date&&g.gameId!==fixture.id).sort((a,b)=>b.date.localeCompare(a.date));
 if(!history.length||Date.parse(fixture.date)-Date.parse(history[0].date)>14*86400000)return null;
 const opponent=fixture.home===pick.player.team?fixture.away:fixture.home,estimate=notebookEstimate(history,pick.market,opponent,defense);
 return estimate?{projection:estimate.projection,startsAt:fixture.startsAt??pick.game.startsAt}:null;
}
export function notebookUpdates(pick:NotebookPick,current:{projection:number}|undefined,fixture:CalendarGame|undefined,injuries:PlayerInjury[]|null){
 if(!fixture||fixture.status===3)return [];
 const changes:string[]=[];
 if(fixture.startsAt&&fixture.startsAt!==pick.game.startsAt)changes.push('Cambió el horario del encuentro.');
 if(current&&Math.abs(current.projection-pick.projection)>=.099)changes.push('Cambió la proyección desde que guardaste la selección.');
 if(injuries){
  const next=injuries.find(row=>row.playerId===pick.player.id);
  if(next&&(next.status!==pick.availability?.status||next.reason!==pick.availability?.reason))changes.push(`Reporte actualizado: ${next.status} · ${next.reason}.`);
  else if(!next&&pick.availability)changes.push('Ya no figura el reporte individual anterior; confirmá la disponibilidad.');
 }
 return changes;
}
