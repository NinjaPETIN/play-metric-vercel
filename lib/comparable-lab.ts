import {value,type Game,type Market} from './analytics';
import type {TeamGame} from './nba-snapshot';
export type ComparableTarget={minutes:number;tolerance:number;venue:'all'|'home'|'away';opponent:string;date:string;gap:'all'|'consecutive'|'break'};
export function registeredGap(game:Pick<Game,'gameId'|'date'|'team'>,calendar:Pick<TeamGame,'id'|'date'|'home'|'away'>[]){
 if(!game.team||!calendar.some(g=>g.id===game.gameId&&g.date===game.date&&[g.home,g.away].includes(game.team!)))return null;
 const prior=calendar.filter(g=>g.date<game.date&&[g.home,g.away].includes(game.team!)).sort((a,b)=>b.date.localeCompare(a.date))[0];
 if(!prior)return null;const days=(Date.parse(game.date)-Date.parse(prior.date))/86400000;return Number.isInteger(days)&&days>0?days:null;
}
export function findComparableGames(games:Game[],calendar:Pick<TeamGame,'id'|'date'|'home'|'away'>[],market:Market,target:ComparableTarget){
 if(!Number.isFinite(target.minutes)||target.minutes<1||target.minutes>100||!Number.isFinite(target.tolerance)||target.tolerance<0||target.tolerance>48||!/^\d{4}-\d{2}-\d{2}$/.test(target.date))return [];
 const seen=new Set<string>();
 return games.flatMap(g=>{
  const key=g.gameId??g.date;if(seen.has(key)||!g.played||!Number.isFinite(g.minutes)||g.minutes<=0||g.date>=target.date||!Number.isFinite(value(g,market))||value(g,market)===null)return [];seen.add(key);
  const delta=Math.abs(g.minutes-target.minutes),gap=registeredGap(g,calendar);
  if(delta>target.tolerance||target.venue!=='all'&&g.home!==(target.venue==='home')||target.opponent!=='all'&&g.opponent!==target.opponent||target.gap==='consecutive'&&gap!==1||target.gap==='break'&&(gap===null||gap<2))return [];
  return [{game:g,delta,gap,reasons:[`${g.minutes.toLocaleString('es-AR')} min · diferencia ${delta.toLocaleString('es-AR')}`,g.home?'Local':'Visitante',gap===null?'Separación sin cobertura':gap+' días desde el partido anterior registrado',...(target.opponent!=='all'?['Mismo rival']:[])]}];
 }).sort((a,b)=>a.delta-b.delta||b.game.date.localeCompare(a.game.date));
}
export function minuteScenario(games:Game[],market:Market,minutes:number){
 const valid=games.filter(g=>g.played&&Number.isFinite(g.minutes)&&g.minutes>=8&&value(g,market)!==null&&Number.isFinite(value(g,market)));
 if(!Number.isFinite(minutes)||minutes<1||minutes>48||valid.length<5)return {n:valid.length,estimate:null,range:null};
 const total=valid.reduce((s,g)=>s+g.minutes,0),estimate=valid.reduce((s,g)=>s+value(g,market)!,0)/total*minutes,scaled=valid.map(g=>value(g,market)!/g.minutes*minutes).sort((a,b)=>a-b),q=(p:number)=>{const i=(scaled.length-1)*p,l=Math.floor(i);return scaled[l]+(scaled[Math.ceil(i)]-scaled[l])*(i-l);};
 return {n:valid.length,estimate,range:[q(.25),q(.75)] as [number,number]};
}
