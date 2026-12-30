import {databaseClient} from './database-env';
import {notebookQuality} from './notebook-quality';
import {cachedNbaRead} from './read-cache';
import {loadCalendar,loadDashboard} from './provider';
import {rankTeamDefense} from './team-defense';
import {normalizePlayerInjuries} from './player-injuries';
import {readEspn} from './espn-nba-read';
import {buildNotebook,notebookDay,notebookVersion} from './notebook';

export async function notebookInputs(){
 const [data,calendar,injuries,report]=await Promise.all([
  cachedNbaRead('libreta:history',()=>loadDashboard(undefined,'regular',true)),
  cachedNbaRead('calendar',loadCalendar),
  cachedNbaRead('player-injuries',async()=>({players:normalizePlayerInjuries(await readEspn('injuries')),fetchedAt:new Date().toISOString()})).catch(()=>null),
  databaseClient().execute({sql:'select key,payload from provider_cache where key in (?,?)',args:['pm:sync:regular','pm:sync:calendar']}).then(r=>{const reports=r.rows.map(row=>JSON.parse(String(row.payload)));return reports.length===2?{status:reports.every(row=>row.status==='ready')?'ready':'unverified',checkedAt:reports.map(row=>row.checkedAt).filter(Boolean).sort()[0]}:null;}).catch(()=>null),
 ]);
 if(!calendar)throw Error('Calendario no disponible.');
 const stale=!!(data as {dataStale?:boolean}).dataStale||!!(calendar as {dataStale?:boolean}).dataStale;
 return {data,calendar,injuries,quality:notebookQuality(calendar.games,data.teamGames,report,stale)};
}
export async function notebookFeed(){
 const {data,calendar,injuries,quality}=await notebookInputs(),now=Date.now(),defense=rankTeamDefense(data.teamGames,data.players);
 const picks=buildNotebook({players:data.players,games:calendar.games,defense,injuries:injuries?.players??null,now,sourceAt:data.fetchedAt,season:data.season}).map(pick=>({...pick,injuriesAt:injuries?.fetchedAt??null}));
 const games=calendar.games.filter(g=>g.competition==='regular'&&g.startsAt&&notebookDay(g.startsAt)>=notebookDay(now)&&Date.parse(g.startsAt)<now+7*86400000).map(g=>({id:g.id,home:g.home,away:g.away,startsAt:g.startsAt!,status:g.status}));
 // Bounded public preview; no full history or private account data leaves this route.
 const counts=new Map<string,number>();
 const bounded=picks.filter(p=>{const day=notebookDay(p.game.startsAt),count=counts.get(day)??0;counts.set(day,count+1);return count<48;});
 return {quality,version:notebookVersion,picks:bounded,games,generatedAt:new Date(now).toISOString(),sourceAt:data.fetchedAt,season:data.season,injuriesAt:injuries?.fetchedAt??null,dataStale:!!(data as {dataStale?:boolean}).dataStale||!!(calendar as {dataStale?:boolean}).dataStale};
}
export type NotebookFeed=Awaited<ReturnType<typeof notebookFeed>>;
