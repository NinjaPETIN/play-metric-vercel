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
export function homePicks(players:Player[],watch:{players:string[];teams:string[]},limit=6,market:HomeMarket='points',source='explore'){
 const ranked=rankedPlayers(players,market,1),following=new Set(watch.players),teams=new Set(watch.teams),followed=(p:Player)=>following.has('nba:'+p.id)||teams.has(p.currentTeam??p.team);
 return [...ranked.filter(row=>followed(row.player)),...(source==='following'?[]:ranked.filter(row=>!followed(row.player)))].slice(0,limit);
}
export function homeChanges(players:Player[],limit=4,mode='minutes',market:HomeMarket='points'){
 return players.flatMap(player=>{const stat=player.catalogStats?.[market],comparison=stat?.comparison;if(!comparison||comparison.recentN<=0||comparison.previousN<=0)return [];const delta=mode==='minutes'?comparison.minutesDelta:comparison.averageDelta,after=mode==='minutes'?comparison.recentMinutes:stat?.average,before=mode==='minutes'?comparison.previousMinutes:after==null?null:after-delta;return Number.isFinite(delta)&&delta!==0&&after!=null&&before!=null&&Number.isFinite(before)&&Number.isFinite(after)?[{player,comparison,delta,before,after}]:[];}).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.player.name.localeCompare(b.player.name,'es')).slice(0,limit);
}
export function homeLeaders(players:Player[],market:HomeMarket,limit=6):{player:Player;stat:CatalogStat}[]{return rankedPlayers(players,market,5).slice(0,limit);}
export function homeGameDay(game:Pick<CalendarGame,'date'|'startsAt'>){return game.startsAt?new Date(game.startsAt).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}):game.date;}
export function homeGames(games:CalendarGame[],now:number,teams:string[]=[]){
 if(!now)return [];
 const today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),current=games.filter(g=>homeGameDay(g)===today);
 const priority=(sample:CalendarGame[])=>orderScoreboardGames(sample).sort((a,b)=>scoreboardPriority(a.status)-scoreboardPriority(b.status)||Number(teams.includes(b.home)||teams.includes(b.away))-Number(teams.includes(a.home)||teams.includes(a.away))).slice(0,3);
 if(current.length)return priority(current);
 const previous=games.filter(g=>g.status===3&&homeGameDay(g)<today).sort((a,b)=>homeGameDay(b).localeCompare(homeGameDay(a))),day=previous[0]?homeGameDay(previous[0]):games.filter(g=>homeGameDay(g)>today).map(homeGameDay).sort()[0];
 return day?priority(games.filter(g=>homeGameDay(g)===day)):[];
}
export function homeResultGames(player:Player,market:HomeMarket,values:Array<number|null>){
 const games=catalogHistory(player,defaultCatalogOptions).slice(0,10).reverse();
 return games.length===values.length&&games.every((g,i)=>g[market]===values[i])?games:[];
}
