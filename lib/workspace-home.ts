import type {CalendarGame} from './calendar-live';
import {orderScoreboardGames} from './scoreboard-order';
import type {Player} from './data';
import type {CatalogStat} from './catalog-summary';
export type HomeMarket='points'|'rebounds'|'assists';
function rankedPlayers(players:Player[],market:HomeMarket,minimum:number){
 return players.flatMap(player=>{const stat=player.catalogStats?.[market];return stat&&stat.n>=minimum&&stat.average!==null&&Number.isFinite(stat.average)?[{player,stat}]:[];}).sort((a,b)=>b.stat.average!-a.stat.average!||b.stat.n-a.stat.n||a.player.name.localeCompare(b.player.name,'es'));
}
export function homePicks(players:Player[],watch:{players:string[];teams:string[]},limit=6){
 const ranked=rankedPlayers(players,'points',1),following=new Set(watch.players),teams=new Set(watch.teams),followed=(p:Player)=>following.has('nba:'+p.id)||teams.has(p.currentTeam??p.team);
 return [...ranked.filter(row=>followed(row.player)),...ranked.filter(row=>!followed(row.player))].slice(0,limit);
}
export function homeChanges(players:Player[],limit=4){
 return players.flatMap(player=>{const comparison=player.catalogStats?.points?.comparison;return comparison&&comparison.recentN>0&&comparison.previousN>0&&Number.isFinite(comparison.minutesDelta)&&comparison.minutesDelta!==0&&Number.isFinite(comparison.previousMinutes)&&Number.isFinite(comparison.recentMinutes)?[{player,comparison}]:[];}).sort((a,b)=>Math.abs(b.comparison.minutesDelta)-Math.abs(a.comparison.minutesDelta)||a.player.name.localeCompare(b.player.name,'es')).slice(0,limit);
}
export function homeLeaders(players:Player[],market:HomeMarket,limit=6):{player:Player;stat:CatalogStat}[]{return rankedPlayers(players,market,5).slice(0,limit);}
export function homeGameDay(game:Pick<CalendarGame,'date'|'startsAt'>){return game.startsAt?new Date(game.startsAt).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}):game.date;}
export function homeGames(games:CalendarGame[],now:number){
 if(!now)return [];
 const today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),current=games.filter(g=>homeGameDay(g)===today);
 if(current.length)return orderScoreboardGames(current).slice(0,3);
 const previous=games.filter(g=>g.status===3&&homeGameDay(g)<today).sort((a,b)=>homeGameDay(b).localeCompare(homeGameDay(a))),day=previous[0]?homeGameDay(previous[0]):games.filter(g=>homeGameDay(g)>today).map(homeGameDay).sort()[0];
 return day?orderScoreboardGames(games.filter(g=>homeGameDay(g)===day)).slice(0,3):[];
}
