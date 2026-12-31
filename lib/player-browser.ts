import {markets,type Market} from './analytics';
import type {Player} from './data';
import type {CatalogStat} from './catalog-summary';
import {teamNames} from './team-overview';
export type BrowserMode='radar'|'catalog'|'comparison';
export type PlayerBrowserOptions={market:Market;last:number;team:string;query:string;sort:'average'|'rate'|'minutes'|'name';minGames:number;minMinutes:number;following:boolean;today?:boolean;minMinutesExclusive?:boolean};
export type BrowserRow={player:Player;stat:CatalogStat};
export const browserDefaults=(mode:BrowserMode):PlayerBrowserOptions=>({market:'points',last:10,team:'all',query:'',sort:'average',minGames:mode==='radar'?5:1,minMinutes:0,following:false});
export const normalizePlayerQuery=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const bounded=(raw:string|null,fallback:number,min:number,max:number)=>raw!==null&&raw.trim()!==''&&Number.isFinite(Number(raw))?Math.min(max,Math.max(min,Math.floor(Number(raw)))):fallback;
export function parsePlayerBrowser(q:URLSearchParams,mode:BrowserMode):PlayerBrowserOptions{
 const d=browserDefaults(mode),market=q.get('stat'),last=Number(q.get('last')),sort=q.get('sort'),team=q.get('team');
 const options:PlayerBrowserOptions={...d,market:market&&Object.hasOwn(markets,market)?market as Market:d.market,last:q.has('last')&&[0,5,10,20,30].includes(last)?last:d.last,team:team&&Object.hasOwn(teamNames,team)?team:'all',query:(q.get('q')??'').slice(0,80),sort:['average','rate','minutes','name'].includes(sort??'')?sort as PlayerBrowserOptions['sort']:d.sort,minGames:bounded(q.get('min'),d.minGames,1,82),minMinutes:q.has('minutes')&&Number.isFinite(Number(q.get('minutes')))?Math.max(0,Math.min(60,Number(q.get('minutes')))):0,following:q.get('following')==='1'};
 if(q.get('today')==='1')options.today=true;if(q.get('minutesOp')==='gt')options.minMinutesExclusive=true;
 if(options.last>0)options.minGames=Math.min(options.minGames,options.last);return options;
}
export function playerBrowserPath(mode:BrowserMode,options:PlayerBrowserOptions){
 const d=browserDefaults(mode),q=new URLSearchParams();if(options.market!==d.market)q.set('stat',options.market);if(options.last!==d.last)q.set('last',String(options.last));if(options.team!=='all')q.set('team',options.team);if(options.query)q.set('q',options.query.slice(0,80));if(options.sort!==d.sort)q.set('sort',options.sort);if(options.minGames!==d.minGames)q.set('min',String(options.minGames));if(options.minMinutes)q.set('minutes',String(options.minMinutes));if(options.following)q.set('following','1');if(options.today)q.set('today','1');if(options.minMinutesExclusive)q.set('minutesOp','gt');return (mode==='radar'?'/radar':mode==='comparison'?'/comparador':'/explorar')+(q.size?'?'+q.toString():'');
}
export function playerBrowserRows(players:Player[],options:PlayerBrowserOptions,watch:{players:string[];teams:string[]},playingTeams?:Set<string>):BrowserRow[]{
 const text=normalizePlayerQuery(options.query.trim());
 return players.flatMap(player=>{const stat=player.catalogStats?.[options.market],team=player.currentTeam??player.team;if(!stat||stat.n<options.minGames||stat.average===null||!Number.isFinite(stat.average)||options.team!=='all'&&team!==options.team||options.minMinutes>0&&(stat.minutesAverage==null||(options.minMinutesExclusive?stat.minutesAverage<=options.minMinutes:stat.minutesAverage<options.minMinutes))||options.today&&!playingTeams?.has(team)||options.following&&!watch.players.includes('nba:'+player.id)&&!watch.teams.includes(team)||!normalizePlayerQuery(player.name+' '+team+' '+(teamNames[team]??'')).includes(text))return [];return [{player,stat}];}).sort((a,b)=>{
  const primary=options.sort==='name'?a.player.name.localeCompare(b.player.name,'es'):options.sort==='rate'?(b.stat.rate??-1)-(a.stat.rate??-1):options.sort==='minutes'?(b.stat.comparison?Math.abs(b.stat.comparison.minutesDelta):-1)-(a.stat.comparison?Math.abs(a.stat.comparison.minutesDelta):-1):(b.stat.average??-1)-(a.stat.average??-1);
  return primary||b.stat.n-a.stat.n||(b.stat.minutesAverage??-1)-(a.stat.minutesAverage??-1)||(b.stat.average??-1)-(a.stat.average??-1)||a.player.name.localeCompare(b.player.name,'es');
 });
}
