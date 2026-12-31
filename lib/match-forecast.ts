import type {Calendar} from './nba-snapshot';
import type {Player} from './data';
import type {Game} from './analytics';
import type {PlayerInjury} from './player-injuries';
import {matchContext} from './calendar-context';
export type ForecastMatch=Calendar['games'][number];
export const forecastVersion='previa-v1';
export const forecastMarkets=['points','rebounds','assists','fieldGoalsAttempted','threeAttempts'] as const;
export type ForecastMarket=typeof forecastMarkets[number];
export const forecastLabels:Record<ForecastMarket,string>={points:'Puntos',rebounds:'Rebotes',assists:'Asistencias',fieldGoalsAttempted:'Tiros intentados',threeAttempts:'Triples intentados'};
const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length;
const round=(v:number)=>Math.round(v*10)/10;
const quantile=(v:number[],p:number)=>{const s=v.toSorted((a,b)=>a-b),i=(s.length-1)*p;return s[Math.floor(i)]+(s[Math.ceil(i)]-s[Math.floor(i)])*(i%1);};
function finals(games:ForecastMatch[],match:ForecastMatch){
 const seen=new Map<string,ForecastMatch[]>();for(const g of games){const rows=seen.get(g.id)??[];rows.push(g);seen.set(g.id,rows);}
 return [...seen.values()].filter(rows=>rows.length===1||rows.every(g=>g.home===rows[0].home&&g.away===rows[0].away&&g.homeScore===rows[0].homeScore&&g.awayScore===rows[0].awayScore&&g.date===rows[0].date)).map(rows=>rows[0]).filter(g=>g.id!==match.id&&g.competition===match.competition&&g.status===3&&g.home!==g.away&&g.date<match.date&&g.homeScore!==null&&g.awayScore!==null&&Number.isFinite(g.homeScore)&&Number.isFinite(g.awayScore)&&g.homeScore>0&&g.awayScore>0).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}
function teamSample(games:ForecastMatch[],team:string){
 const rows=games.filter(g=>g.home===team||g.away===team).slice(0,30),recent=rows.slice(0,10);
 const scored=(g:ForecastMatch)=>(g.home===team?g.homeScore:g.awayScore)!,allowed=(g:ForecastMatch)=>(g.home===team?g.awayScore:g.homeScore)!;
 return {n:rows.length,scored:rows.length?mean(recent.map(scored))*.7+mean(rows.map(scored))*.3:null,allowed:rows.length?mean(recent.map(allowed))*.7+mean(rows.map(allowed))*.3:null,values:recent.map(scored)};
}
export function teamForecast(games:ForecastMatch[],match:ForecastMatch){
 const prior=finals(games,match),away=teamSample(prior,match.away),home=teamSample(prior,match.home);
 if(away.n<8||home.n<8)return null;
 const homeEdge=prior.length>=40?Math.max(-3,Math.min(3,mean(prior.slice(0,150).map(g=>g.homeScore!-g.awayScore!))/2)):0;
 return {away:round((away.scored!+home.allowed!)/2-homeEdge),home:round((home.scored!+away.allowed!)/2+homeEdge),samples:[away,home]};
}
const bucket=(margin:number)=>margin< -10?0:margin< -4?1:margin<=4?2:margin<=10?3:4;
export function validateForecast(games:ForecastMatch[],match:ForecastMatch){
 const prior=finals(games,match),rows=prior.slice(0,180).toReversed().flatMap(g=>{const p=teamForecast(prior,g);return p?[{id:g.id,away:p.away,home:p.home,actualAway:g.awayScore!,actualHome:g.homeScore!,baselineAway:p.samples[0].scored!,baselineHome:p.samples[1].scored!,date:g.date}]:[];});
 // The calibration set ends on a complete date; validation only uses later dates.
 const splitDate=rows[Math.floor(rows.length*.6)]?.date,calibration=rows.filter(r=>splitDate&&r.date<splitDate),test=rows.filter(r=>splitDate&&r.date>=splitDate),bins=Array.from({length:5},()=>({n:0,wins:0}));
 for(const r of calibration){const b=bins[bucket(r.home-r.away)];b.n++;b.wins+=Number(r.actualHome>r.actualAway);}
 const base=calibration.length?calibration.filter(r=>r.actualHome>r.actualAway).length/calibration.length:.5;
 let brier=0,baselineBrier=0,probabilityN=0,predicted=0,wins=0;
 for(const r of test){const bin=bins[bucket(r.home-r.away)];if(bin.n<15)continue;const p=(bin.wins+1)/(bin.n+2),actual=Number(r.actualHome>r.actualAway);brier+=(p-actual)**2;baselineBrier+=(base-actual)**2;predicted+=p;wins+=actual;probabilityN++;}
 const errors=calibration.flatMap(r=>[r.actualAway-r.away,r.actualHome-r.home]),range=errors.length>=60?[quantile(errors,.1),quantile(errors,.9)] as [number,number]:null;
 const n=test.length,absolute=test.flatMap(r=>[Math.abs(r.away-r.actualAway),Math.abs(r.home-r.actualHome)]),baseline=test.flatMap(r=>[Math.abs(r.baselineAway-r.actualAway),Math.abs(r.baselineHome-r.actualHome)]);
 const reliable=probabilityN>=30&&brier<baselineBrier&&Math.abs(predicted-wins)/probabilityN<=.1;
 return {version:forecastVersion,n,from:test[0]?.date??null,through:test.at(-1)?.date??null,mae:n?round(mean(absolute)):null,baselineMae:n?round(mean(baseline)):null,winnerAccuracy:n?Math.round(test.filter(r=>(r.home>r.away)===(r.actualHome>r.actualAway)).length/n*100):null,rangeCoverage:n&&range?Math.round(test.flatMap(r=>[Number(r.actualAway>=r.away+range[0]&&r.actualAway<=r.away+range[1]),Number(r.actualHome>=r.home+range[0]&&r.actualHome<=r.home+range[1])]).reduce((a,b)=>a+b,0)/(n*2)*100):null,probabilityN,brier:probabilityN?Math.round(brier/probabilityN*1000)/1000:null,baselineBrier:probabilityN?Math.round(baselineBrier/probabilityN*1000)/1000:null,reliable,bins,range};
}
export type ForecastMetric={projection:number;range:[number,number];average:number;n:number;recent:{date:string;opponent:string;value:number}[]};
export type ForecastPlayer={id:string;name:string;team:string;n:number;minutes:number;availability:{status:string;reason:string}|null;metrics:Partial<Record<ForecastMarket,ForecastMetric>>};
export function buildForecast(calendar:Calendar,match:ForecastMatch,players:Player[],sourceAt:string,injuries:PlayerInjury[]|null=null,now=Date.now()){
 const prior=finals(calendar.games,match),projection=teamForecast(prior,match),validation=validateForecast(prior,match),context=matchContext(prior,match),before=match.status===1&&!!match.startsAt&&Date.parse(match.startsAt)>now;
 const actualFixtures=new Map(prior.map(g=>[g.id,g]));
 const teamFor=(g:Game)=>{const f=g.gameId?actualFixtures.get(g.gameId):undefined;return f&&g.date===f.date&&(!g.team||g.team===(g.home?f.home:f.away))&&g.opponent===(g.home?f.away:f.home)?(g.home?f.home:f.away):null;};
 const candidates=players.flatMap(player=>{
  const seen=new Set<string>(),history=player.games.filter(g=>{if(!g.gameId||seen.has(g.gameId)||!teamFor(g)||!g.played||!Number.isFinite(g.minutes)||g.minutes<=0||g.minutes>65)return false;seen.add(g.gameId);return true;}).sort((a,b)=>b.date.localeCompare(a.date));
  const team=before?(player.currentTeam===null?null:player.currentTeam??player.team):history[0]?teamFor(history[0]):null;
  if(!team||![match.away,match.home].includes(team)||history.length<8||Date.parse(match.date)-Date.parse(history[0].date)>14*86400000)return [];
  const injury=before?injuries?.find(r=>r.playerId===player.id&&(!r.team||r.team===team)):null;if(injury?.status==='Fuera')return [];
  const sample=history.slice(0,10),five=sample.slice(0,5),minutes=Math.min(42,mean(five.map(g=>g.minutes))*.6+mean(sample.map(g=>g.minutes))*.4);if(minutes<15)return [];
  const metrics:ForecastPlayer['metrics']={};
  for(const market of forecastMarkets){const valid=sample.filter(g=>Number.isFinite(g[market])&&g[market]!>=0),season=history.filter(g=>Number.isFinite(g[market])&&g[market]!>=0);if(valid.length<8)continue;
   const short=valid.slice(0,5),perMinute=(rows:Game[])=>rows.reduce((s,g)=>s+g[market]!,0)/rows.reduce((s,g)=>s+g.minutes,0),estimate=round((perMinute(short)*.3+perMinute(valid)*.5+perMinute(season)*.2)*minutes),values=valid.map(g=>g[market]!),average=mean(values),spread=Math.max(1,Math.sqrt(mean(values.map(v=>(v-average)**2))));
   metrics[market]={projection:estimate,range:[round(Math.max(0,estimate-spread)),round(estimate+spread)],average:round(average),n:valid.length,recent:valid.toReversed().map(g=>({date:g.date,opponent:g.opponent,value:g[market]!}))};
  }
  return metrics.points?[{id:player.id,name:player.name,team,n:sample.length,minutes:round(minutes),availability:injury?{status:injury.status,reason:injury.reason}:null,metrics}]:[];
 });
 const ranked=[match.away,match.home].map(team=>candidates.filter(p=>p.team===team).sort((a,b)=>b.metrics.points!.projection-a.metrics.points!.projection||a.id.localeCompare(b.id)).slice(0,4)),selected=Array.from({length:4},(_,i)=>ranked.flatMap(rows=>rows[i]?[rows[i]]:[])).flat();
 const teams=[match.away,match.home].map((team,i)=>{const s=teamSample(prior,team),estimate=projection?(i?projection.home:projection.away):null,spread=s.values.length>1?Math.max(1,Math.sqrt(mean(s.values.map(v=>(v-mean(s.values))**2)))):null;return {team,n:s.n,projection:estimate,range:estimate===null?null:validation.range?[round(Math.max(0,estimate+validation.range[0])),round(estimate+validation.range[1])]:spread===null?null:[round(Math.max(0,estimate-spread)),round(estimate+spread)],rangeKind:validation.range?'historical':'indicative',scored:s.scored===null?null:round(s.scored),allowed:s.allowed===null?null:round(s.allowed),restDays:context.teams.find(t=>t.team===team)?.restDays??null};});
 const bin=projection?validation.bins[bucket(projection.home-projection.away)]:null,probability=validation.reliable&&bin&&bin.n>=25?{home:Math.round((bin.wins+1)/(bin.n+2)*100),away:100-Math.round((bin.wins+1)/(bin.n+2)*100),n:bin.n}:null;
 return {version:forecastVersion,match:{id:match.id,home:match.home,away:match.away,date:match.date,startsAt:match.startsAt,competition:match.competition},season:calendar.season,sourceAt,generatedAt:new Date(now).toISOString(),injuriesAvailable:before&&injuries!==null,basis:before?'estimate' as const:'reconstruction' as const,capturedAt:null as string|null,teams,players:selected,validation,probability};
}
export type MatchForecast=ReturnType<typeof buildForecast>;
export function forecastAnalysis(f:MatchForecast,p:ForecastPlayer,market:ForecastMarket){const q=new URLSearchParams({contextGame:f.match.id,players:p.id,stat:market,last:'10',season:String(f.season),competition:f.match.competition,to:p.metrics[market]?.recent.at(-1)?.date??f.match.date,contextRival:f.match.home===p.team?f.match.away:f.match.home});return '/mesa?'+q;}
export function forecastNotebook(f:MatchForecast,p:ForecastPlayer,market:ForecastMarket){return '/libreta?'+new URLSearchParams({origin:'previa',stat:market,season:String(f.season),competition:f.match.competition,to:p.metrics[market]?.recent.at(-1)?.date??f.match.date,contextGame:f.match.id,contextRival:f.match.home===p.team?f.match.away:f.match.home,name:p.name,date:new Date(f.match.startsAt??f.match.date+'T12:00:00Z').toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),game:f.match.id,player:p.id,market});}
export function forecastOutcome(f:MatchForecast,match:ForecastMatch,players:Player[]){
 const final=match.id===f.match.id&&match.home===f.match.home&&match.away===f.match.away&&match.date===f.match.date&&match.startsAt===f.match.startsAt&&match.competition===f.match.competition&&match.status===3;
 const teams=f.teams.map(t=>{const actual=final?(t.team===match.home?match.homeScore:match.awayScore):null;return {team:t.team,actual,error:actual===null||t.projection===null?null:round(t.projection-actual)};});
 const results=f.players.map(p=>{const record=players.find(r=>r.id===p.id)?.games.find(g=>g.gameId===f.match.id&&g.date===f.match.date&&g.opponent===(p.team===f.match.home?f.match.away:f.match.home)&&g.home===(p.team===f.match.home)&&(!g.team||g.team===p.team));return {id:p.id,void:final&&!!record&&(!record.played||record.minutes===0),metrics:Object.fromEntries(forecastMarkets.map(m=>{const actual=final&&record?.played&&record.minutes>0&&Number.isFinite(record[m])?record[m]!:null;return [m,{actual,error:actual===null||!p.metrics[m]?null:round(p.metrics[m]!.projection-actual)}];})) as Record<ForecastMarket,{actual:number|null;error:number|null}>};});
 return {status:final?'final' as const:match.status===2?'live' as const:'scheduled' as const,teams,players:results};
}
export type ForecastOutcome=ReturnType<typeof forecastOutcome>;
export type ForecastHistory={recorded:number;settled:number;mae:number|null;rows:{id:string;away:string;home:string;date:string;projected:string;actual:string;error:number}[]};
export function recordedForecastHistory(records:MatchForecast[],calendar:Calendar):ForecastHistory{
 const rows=records.filter(f=>f.basis==='estimate'&&f.capturedAt&&Date.parse(f.capturedAt)<Date.parse(f.match.startsAt??'')&&f.version===forecastVersion&&f.season===calendar.season).flatMap(f=>{const g=calendar.games.find(g=>g.id===f.match.id&&g.home===f.match.home&&g.away===f.match.away&&g.date===f.match.date&&g.startsAt===f.match.startsAt&&g.competition===f.match.competition&&g.status===3);if(!g||g.awayScore===null||g.homeScore===null||f.teams.some(t=>t.projection===null))return [];const a=f.teams[0].projection!,h=f.teams[1].projection!;return [{id:g.id,away:g.away,home:g.home,date:g.date,projected:a+'–'+h,actual:g.awayScore+'–'+g.homeScore,error:round((Math.abs(a-g.awayScore)+Math.abs(h-g.homeScore))/2)}];}).sort((a,b)=>b.date.localeCompare(a.date));
 return {recorded:records.length,settled:rows.length,mae:rows.length?round(mean(rows.map(r=>r.error))):null,rows:rows.slice(0,8)};
}
export type ForecastResponse={forecast:MatchForecast;outcome:ForecastOutcome;history:ForecastHistory;quality:'ready'|'unverified';recording:'recorded'|'unavailable'|'not-eligible';changes?:import('./forecast-experience').ForecastChange[]};
