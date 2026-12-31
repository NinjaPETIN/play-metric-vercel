import {forecastChanges} from './forecast-experience';
import {databaseClient} from './database-env';
import {cachedNbaRead} from './read-cache';
import {loadCalendar,loadDashboard} from './provider';
import {normalizePlayerInjuries} from './player-injuries';
import {readEspn} from './espn-nba-read';
import {notebookQuality} from './notebook-quality';
import {MatchForecastStore} from './match-forecast-store';
import {buildForecast,forecastOutcome,recordedForecastHistory,type ForecastResponse} from './match-forecast';
import type {Calendar} from './nba-snapshot';
export async function matchForecastFeed(id:string,includeHistory=true):Promise<ForecastResponse|null>{
 const calendar=await cachedNbaRead<Calendar|null>('calendar',loadCalendar),match=calendar?.games.find(g=>g.id===id);if(!calendar||!match)return null;
 const [data,injuries,report]=await Promise.all([
 cachedNbaRead('preview-history:'+calendar.season+':'+match.competition,()=>loadDashboard(calendar.season,match.competition,true)),
 cachedNbaRead('player-injuries',async()=>({players:normalizePlayerInjuries(await readEspn('injuries')),fetchedAt:new Date().toISOString()})).catch(()=>null),
 databaseClient().execute({sql:'select payload from provider_cache where key in (?,?)',args:['pm:sync:'+match.competition,'pm:sync:calendar']}).then(r=>{const reports=r.rows.map(row=>JSON.parse(String(row.payload)));return reports.length===2?{status:reports.every(r=>r.status==='ready')?'ready':'unverified',checkedAt:reports.map(r=>r.checkedAt).filter(Boolean).sort()[0]}:null;}).catch(()=>null),
 ]);
 const stale=!!(data as {dataStale?:boolean}).dataStale||!!(calendar as {dataStale?:boolean}).dataStale,quality=notebookQuality(calendar.games,data.teamGames,report,stale).status==='ready'?'ready':'unverified',store=new MatchForecastStore(databaseClient());
 const saved=await store.read(calendar.season,match).catch(()=>null),now=Date.now();
 const current=saved??await cachedNbaRead('forecast:'+calendar.season+':'+id+':'+match.status+':'+(Date.parse(match.startsAt??'')>now?'pre':'post'),async()=>buildForecast(calendar,match,data.players,data.fetchedAt,injuries&&now-Date.parse(injuries.fetchedAt)<3600000?injuries.players:null,now));
 const eligible=current.basis==='estimate'&&quality==='ready'&&current.teams.every(t=>t.projection!==null)&&Date.parse(match.startsAt??'')>now&&Date.parse(match.startsAt??'')<=now+86400000;
 const recorded=saved??await store.capture(current,eligible,now).catch(()=>null),forecast=recorded??current;
 const history=recordedForecastHistory(includeHistory?await store.recent().catch(()=>[]):[],calendar);
 const previous=includeHistory?await store.previous(calendar.season,match).catch(()=>null):null,changes=forecastChanges(forecast,match,quality==='ready'?data.players:[],injuries?.players??null,injuries?.fetchedAt??null,now,previous,calendar.games);
 return {forecast,changes,outcome:forecastOutcome(forecast,match,data.players),history,quality,recording:recorded?'recorded':eligible?'unavailable':'not-eligible'};
}
export async function captureMatchForecasts(){
 const calendar=await cachedNbaRead<Calendar|null>('calendar',loadCalendar),now=Date.now();
 const games=calendar?.games.filter(g=>g.status===1&&g.startsAt&&Date.parse(g.startsAt)>now&&Date.parse(g.startsAt)<=now+86400000).slice(0,20)??[];
 let recorded=0,failed=0,blocked=0;
 // Bounded sequential reads share history/cache instead of fetching a season per match.
 for(const game of games)try{const f=await matchForecastFeed(game.id,false);if(f?.recording==='recorded')recorded++;else if(f?.recording==='unavailable')failed++;else blocked++;}catch{failed++;}
 return {checked:games.length,recorded,blocked,failed};
}
