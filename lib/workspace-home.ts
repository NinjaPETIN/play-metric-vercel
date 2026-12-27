import type {CalendarGame} from './calendar-live';
import {orderScoreboardGames} from './scoreboard-order';
export function homeGameDay(game:Pick<CalendarGame,'date'|'startsAt'>){return game.startsAt?new Date(game.startsAt).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}):game.date;}
export function homeGames(games:CalendarGame[],now:number){
 if(!now)return [];
 const today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),current=games.filter(g=>homeGameDay(g)===today);
 if(current.length)return orderScoreboardGames(current).slice(0,3);
 const previous=games.filter(g=>g.status===3&&homeGameDay(g)<today).sort((a,b)=>homeGameDay(b).localeCompare(homeGameDay(a))),day=previous[0]?homeGameDay(previous[0]):games.filter(g=>homeGameDay(g)>today).map(homeGameDay).sort()[0];
 return day?orderScoreboardGames(games.filter(g=>homeGameDay(g)===day)).slice(0,3):[];
}
