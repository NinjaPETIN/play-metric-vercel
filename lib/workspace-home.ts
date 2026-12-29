import type {CalendarGame} from './calendar-live';
import {orderScoreboardGames} from './scoreboard-order';
import type {Player} from './data';
import type {CatalogStat} from './catalog-summary';
import {catalogHistory,defaultCatalogOptions} from './catalog-summary';
import {scoreboardPriority} from './scoreboard-order';
export type HomeMarket='points'|'rebounds'|'assists';
function rankedPlayers(players:Player[],market:HomeMarket,minimum:number){
 return players.flatMap(player=>{const stat=player.catalogStats?.[market];return stat&&stat.n>=minimum&&stat.average!==null&&Number.isFinite(stat.average)?[{player,stat}]:[];}).sort((a,b)=>b.stat.average!-a.stat.average!||b.stat.n-a.stat.n||a.player.name.localeCompare(b.player.name,'es'));
}
export function homePicks(players:Player[],watch:{players:string[];teams:string[]},limit=6,market:HomeMarket='points',source='explore',pins:string[]=[]){
 const ranked=rankedPlayers(players,market,1),following=new Set(watch.players),teams=new Set(watch.teams),followed=(p:Player)=>following.has('nba:'+p.id)||teams.has(p.currentTeam??p.team);
 const rows=[...ranked.filter(row=>followed(row.player)),...(source==='following'?[]:ranked.filter(row=>!followed(row.player)))],order=new Map(pins.slice(0,3).map((id,i)=>[id,i]));
 return rows.sort((a,b)=>(order.get(a.player.id)??3)-(order.get(b.player.id)??3)).slice(0,limit);
}
export function homeNextGame(games:CalendarGame[],team:string,now:number){
 if(!now)return null;
 return games.filter(g=>(g.home===team||g.away===team)&&((g.status===2&&g.live&&!g.live.stale)||(g.status===1&&g.startsAt&&Number.isFinite(Date.parse(g.startsAt))&&Date.parse(g.startsAt)>=now))).sort((a,b)=>Number(b.status===2)-Number(a.status===2)||(a.startsAt??'').localeCompare(b.startsAt??''))[0]??null;
}
export function homePins(raw:string|null){return [...new Set((raw??'').split(',').filter(id=>/^\d{1,10}$/.test(id)))].slice(0,3);}
export function homeChartScale(values:Array<number|null>,line:number|null){return Math.max(1,Number.isFinite(line)?line??0:0,...values.filter((v):v is number=>v!==null&&Number.isFinite(v)));}
export function homeHitBreakdown(stat:CatalogStat){
 const {n,hits,pushes,line}=stat;
 return Number.isInteger(n)&&n>0&&hits!==null&&pushes!==null&&Number.isInteger(hits)&&Number.isInteger(pushes)&&hits>=0&&pushes>=0&&hits+pushes<=n&&line!==null&&Number.isFinite(line)?{n,above:hits,equal:pushes,below:n-hits-pushes,line}:null;
}
export function homePersonalRows<T extends {player:{id:string}}>(rows:T[],pins:string[],source:string,expanded:boolean){
 const fixed=source==='explore'?rows.filter(row=>pins.includes(row.player.id)):[],personal=fixed.length>0,suggestions=personal?rows.filter(row=>!pins.includes(row.player.id)):[];
 return {personal,suggestions,rows:personal?(expanded?[...fixed,...suggestions]:fixed):rows};
}
export function homeChanges(players:Player[],limit=4,mode='minutes',market:HomeMarket='points'){
 return players.flatMap(player=>{const stat=player.catalogStats?.[market],comparison=stat?.comparison;if(!comparison||comparison.recentN<=0||comparison.previousN<=0)return [];const delta=mode==='minutes'?comparison.minutesDelta:comparison.averageDelta,after=mode==='minutes'?comparison.recentMinutes:stat?.average,before=mode==='minutes'?comparison.previousMinutes:after==null?null:after-delta;return Number.isFinite(delta)&&delta!==0&&after!=null&&before!=null&&Number.isFinite(before)&&Number.isFinite(after)?[{player,comparison,delta,before,after}]:[];}).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.player.name.localeCompare(b.player.name,'es')).slice(0,limit);
}
export function homeLeaders(players:Player[],market:HomeMarket,limit=6):{player:Player;stat:CatalogStat}[]{return rankedPlayers(players,market,5).slice(0,limit);}
const argentinaDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'});
export function homeGameDay(game:Pick<CalendarGame,'date'|'startsAt'>){return game.startsAt?argentinaDay.format(new Date(game.startsAt)):game.date;}
export function homeGames(games:CalendarGame[],now:number,teams:string[]=[]){
 if(!now)return [];
 const today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),current=games.filter(g=>homeGameDay(g)===today);
 const priority=(sample:CalendarGame[])=>orderScoreboardGames(sample).sort((a,b)=>scoreboardPriority(a.status)-scoreboardPriority(b.status)||Number(teams.includes(b.home)||teams.includes(b.away))-Number(teams.includes(a.home)||teams.includes(a.away))).slice(0,3);
 if(current.length)return priority(current);
 const previous=games.filter(g=>g.status===3&&homeGameDay(g)<today).sort((a,b)=>homeGameDay(b).localeCompare(homeGameDay(a))),day=previous[0]?homeGameDay(previous[0]):games.filter(g=>homeGameDay(g)>today).map(homeGameDay).sort()[0];
 return day?priority(games.filter(g=>homeGameDay(g)===day)):[];
}
export function homeResultGames(player:Player,market:HomeMarket,values:Array<number|null>,last=10){
 const games=catalogHistory(player,defaultCatalogOptions).slice(0,last).reverse();
 return games.length===values.length&&games.every((g,i)=>g[market]===values[i])?games:[];
}
