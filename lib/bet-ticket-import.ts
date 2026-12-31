import {parseBetTicket,type TicketHint} from './bet-ticket-parser';
import {teamNames} from './team-overview';
import type {BetOptions,BetLegInput} from './bet-tickets';
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const day=(g:BetOptions['games'][number])=>g.startsAt?new Date(g.startsAt).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}):g.date;
function dates(text:string,games:BetOptions['games'],now:number){
 const s=norm(text.split(/\r?\n/).filter((l,i,all)=>!/fecha de compra|apuesta realizada|placed at|placed on|cread[ao]|aceptad[ao]/i.test(l)&&!(/^\s*\d{1,3}\s*\/\s*\d{1,3}\s*$/.test(l)&&/points|puntos|rebotes|rebounds|assists|asistencias|triples|over|under|mas de|más de|menos de/i.test(all[i-1]??''))).join('\n')),result=new Set<string>(),years=new Set(games.map(g=>Number(day(g).slice(0,4))));
 const put=(y:number,m:number,d:number)=>{const date=new Date(Date.UTC(y,m-1,d));if(date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d)result.add(date.toISOString().slice(0,10));};
 for(const m of s.matchAll(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/g))put(+m[1],+m[2],+m[3]);
 for(const m of s.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\b/g)){if(!m[3]&&/[\d]/.test(s[(m.index??0)+m[0].length]??''))continue;for(const y of m[3]?[+m[3]]:years){put(y,+m[2],+m[1]);put(y,+m[1],+m[2]);}}
 if(/\b(hoy|today|manana|tomorrow)\b/.test(s))result.add(new Date(now+(/\b(manana|tomorrow)\b/.test(s)?86400000:0)).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}));
 const months=['ene|enero|jan|january','feb|febrero|february','mar|marzo|march','abr|abril|apr|april','may|mayo','jun|junio|june','jul|julio|july','ago|agosto|aug|august','sep|sept|septiembre|september','oct|octubre|october','nov|noviembre|november','dic|diciembre|dec|december'];
 months.forEach((names,index)=>{for(const re of [new RegExp('\\b(\\d{1,2})\\s+(?:de\\s+)?(?:'+names+')\\b','g'),new RegExp('\\b(?:'+names+')\\s+(\\d{1,2})\\b','g')])for(const m of s.matchAll(re))for(const y of years)put(y,index+1,+m[1]);});
 return result;
}
function teams(text:string){const s=norm(text);return Object.entries(teamNames).filter(([code,name])=>new RegExp('\\b'+code+'\\b').test(text)||new RegExp('\\b'+norm(name.split(' ').at(-1)!)+'\\b').test(s)||s.includes(norm(name))).map(([code])=>code);}
export type ImportedLeg=TicketHint&{gameId:string;candidates:BetOptions['games'];reason:string};
export function importBetTicket(text:string,options:BetOptions,now=Date.now()){
 const hints=parseBetTicket(text,options.players),globalDates=dates(text,options.games,now),warnings:string[]=[];
 const rows:ImportedLeg[]=hints.map(h=>{const p=options.players.find(p=>p.id===h.playerId)!,localDates=dates(h.context??'',options.games,now),localTeams=teams(h.context??''),dateSet=globalDates.size>1&&localTeams.length!==2?globalDates:localDates.size?localDates:globalDates,globalTeams=teams(text),mentioned=localTeams.length===2?localTeams:globalTeams.length===2?globalTeams:[];
  let candidates=options.games.filter(g=>(dateSet.size?p.teams:[p.team]).some(t=>t===g.home||t===g.away));
  if(mentioned.length===2)candidates=candidates.filter(g=>mentioned.includes(g.home)&&mentioned.includes(g.away));
  if(dateSet.size)candidates=candidates.filter(g=>dateSet.has(day(g))||dateSet.has(g.date));
  else candidates=candidates.filter(g=>{const time=Date.parse(g.startsAt??'');return time>=now-6*3600000&&time<=now+36*3600000;});
  const gameId=candidates.length===1?candidates[0].id:'';
  return {...h,gameId,candidates,reason:h.unsupported?'Mercado parcial o especial no compatible':!gameId?candidates.length?'Hay más de un partido posible':'No pudimos vincular el partido':!h.market?'Falta identificar la estadística':h.side===null?'Falta identificar la dirección':h.line===null?'Falta identificar la línea':''};
 });
 const expected=/(\d{1,2})\s*(?:selecciones|selections|legs|pronosticos)\b/i.exec(norm(text)),markers=[...text.matchAll(/(?:mas de|más de|menos de|over|under)\s*[:(]?\s*\d|\b[OU]\s*[:(]?\s*\d|\d{1,3}\s*\+/gi)].length;
 if(expected&&+expected[1]!==rows.length||markers>rows.length)warnings.push('Hay selecciones de la captura que no pudimos identificar. Revisá el texto antes de importar.');
 if(rows.some(r=>r.unsupported))warnings.push('Este ticket incluye un mercado parcial o especial que no se puede seguir automáticamente.');
 if(!rows.length)warnings.push('No pudimos identificar los jugadores de la captura.');
 return {rows,warnings,automatic:rows.length>0&&rows.length<=12&&!warnings.length&&rows.every(r=>!r.reason&&r.line!==null&&r.market&&r.side&&r.gameId)};
}
export function importedInputs(rows:ImportedLeg[]):BetLegInput[]|null{
 if(!rows.length||rows.some(r=>r.unsupported||!r.gameId||!r.market||!r.side||r.line===null||!Number.isFinite(r.line)||!Number.isInteger(r.line*2)||r.line<0||r.line>300||r.side==='under'&&r.line<=0))return null;
 return rows.map(r=>({gameId:r.gameId,playerId:r.playerId,market:r.market!,side:r.side!,line:r.line!}));
}
