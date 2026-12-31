import {cachedNbaRead} from './read-cache';
import {loadCalendar,loadDashboard} from './provider';
import {readRecentNbaBoxscore} from './live-boxscore-store';
import {databaseClient} from './database-env';
import {BetTicketStore} from './bet-ticket-store';
import {betProgress,betBoxProgress,type BetTicket,type BetFeed,type BetOptions,type BetLegProgress} from './bet-tickets';
import {value} from './analytics';
import type {BoxFeed} from './live-boxscore';
export async function betInputs(){const [calendar,data]=await Promise.all([cachedNbaRead('calendar',loadCalendar),cachedNbaRead('bets:directory',()=>loadDashboard(undefined,'regular',true))]);if(!calendar)throw Error('Calendario no disponible');return {calendar,data};}
export async function betOptions():Promise<BetOptions>{const {calendar,data}=await betInputs(),now=Date.now();return {season:calendar.season,players:data.players.map(p=>({id:p.id,name:p.name,team:p.currentTeam??p.team,teams:[...new Set([p.currentTeam??p.team,...p.games.map(g=>g.team??p.team)])]})),games:calendar.games.filter(g=>Math.abs(Date.parse(g.date)-now)<35*86400000).map(g=>({id:g.id,season:calendar.season,date:g.date,startsAt:g.startsAt,home:g.home,away:g.away,competition:g.competition}))};}
export async function betFeed(user:string):Promise<BetFeed>{
 const store=new BetTicketStore(databaseClient()),tickets=await store.list(user),checkedAt=new Date().toISOString();if(!tickets.length)return {tickets:[],checkedAt};
 const calendar=await cachedNbaRead('calendar',loadCalendar).catch(()=>null),unique=[...new Set(tickets.flatMap(t=>t.legs.map(l=>l.gameId)))];
 const boxes=new Map<string,BoxFeed|null>();
 // Bounded parallel batches share the existing provider cache and live request lease.
 for(let i=0;i<Math.min(24,unique.length);i+=4)await Promise.all(unique.slice(i,i+4).map(async id=>{boxes.set(id,await readRecentNbaBoxscore(id,calendar).catch(()=>null));}));
 const sources=new Map<string,Awaited<ReturnType<typeof loadDashboard>>|null>();
 const historyGroups=new Map<string,BetTicket['legs'][number]['game']>();
 for(const ticket of tickets)for(const leg of ticket.legs)if(!boxes.get(leg.gameId)?.data&&calendar?.games.find(g=>g.id===leg.gameId)?.status===3)historyGroups.set(leg.game.season+':'+leg.game.competition,leg.game);
 const needed=[...historyGroups.entries()].slice(0,4);
 await Promise.all(needed.map(async([key,g])=>{sources.set(key,await cachedNbaRead('bets:history:'+key,()=>loadDashboard(g.season,g.competition,true)).catch(()=>null));}));
 const rows=[],readings=await store.readings(user,tickets);
 for(const ticket of tickets){const old=readings.get(ticket.id),progress:BetLegProgress[]=ticket.legs.map((leg,index)=>{
  const match=calendar?.games.find(g=>g.id===leg.gameId),exact=match&&match.home===leg.game.home&&match.away===leg.game.away&&match.date===leg.game.date&&match.startsAt===leg.game.startsAt&&match.competition===leg.game.competition;
  if(match&&(!exact||/cancel|postpon|posterg|suspend/i.test(match.statusText)))return betProgress(leg,{state:'review',value:old?.[index]?.value??null,at:old?.[index]?.at??null,stale:true,detail:'Horario o estado del encuentro por revisar'});
  const box=betBoxProgress(leg,boxes.get(leg.gameId)??null);if(box)return box;
  const source=sources.get(leg.game.season+':'+leg.game.competition),record=source?.players.find(p=>p.id===leg.playerId)?.games.find(g=>g.gameId===leg.gameId&&g.date===leg.game.date&&(!g.team||g.team===leg.team)&&g.opponent===(leg.team===leg.game.home?leg.game.away:leg.game.home)&&g.home===(leg.team===leg.game.home));
  const confirmed=exact&&match.status===3&&source?.teamGames.some(g=>g.id===leg.gameId&&g.home===match.home&&g.away===match.away&&g.homeScore===match.homeScore&&g.awayScore===match.awayScore)&&record?.played&&record.minutes>0;
  if(confirmed)return {...betProgress(leg,{state:'final',value:value(record!,leg.market),at:source!.fetchedAt,detail:'Final',score:match.away+' '+match.awayScore+' – '+match.homeScore+' '+match.home}),context:{minutes:record!.minutes,attempts:record!.fieldGoalsAttempted??null,fouls:null}};
  if(old?.[index]){const prior=old[index];return {...prior,...(leg.manual?{state:leg.manual,manual:true}:{}),stale:!['won','lost','push','void'].includes(prior.state)};}
  const scheduled=exact&&match.status===1&&Date.parse(match.startsAt??'')>Date.now();
  return betProgress(leg,{state:scheduled?'scheduled':'review',value:null,at:null,detail:!exact?'Horario o encuentro por revisar':match?.statusText??'Sin planilla disponible',stale:!scheduled});
 });
  if(JSON.stringify(progress)!==JSON.stringify(old))await store.remember(user,ticket,progress,checkedAt);rows.push({...ticket,progress});
 }
 return {tickets:rows,checkedAt};
}
export function canonicalBetLegs(input:import('./bet-tickets').BetLegInput[],calendar:Awaited<ReturnType<typeof betInputs>>['calendar'],data:Awaited<ReturnType<typeof betInputs>>['data']):BetTicket['legs']{
 const seen=new Set<string>();return input.map(l=>{const g=calendar.games.find(g=>g.id===l.gameId),p=data.players.find(p=>p.id===l.playerId);if(!g||!p)throw Error('Jugador o partido no encontrado.');const record=p.games.find(r=>r.gameId===g.id&&r.date===g.date&&(!r.team||r.team===(r.home?g.home:g.away))&&r.opponent===(r.home?g.away:g.home)),team=record?(record.home?g.home:g.away):p.currentTeam??p.team;if(![g.home,g.away].includes(team)||!record&&Date.parse(g.date)<Date.now()-7*86400000)throw Error('El jugador no está vinculado a ese encuentro.');const key=l.gameId+':'+l.playerId+':'+l.market;if(seen.has(key))throw Error('Hay una selección repetida en el ticket.');seen.add(key);return {...l,team,playerName:p.name,game:{id:g.id,season:calendar.season,date:g.date,startsAt:g.startsAt,home:g.home,away:g.away,competition:g.competition}};});
}
