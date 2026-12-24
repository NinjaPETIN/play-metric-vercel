import {summarizeGames,value,type Game,type Market} from './analytics';
import type {Player} from './data';
import type {TeamGame} from './nba-snapshot';

export const researchMarkets=['points','rebounds','assists','threes','fieldGoalsAttempted','pra'] as const;
export type ResearchSelection={players:string[];market:Market;last:number;venue:'all'|'home'|'away';opponent:string;minutes:number;line:number|null;season:number|null};
export const defaultResearchSelection:ResearchSelection={players:[],market:'points',last:10,venue:'all',opponent:'all',minutes:0,line:null,season:null};
export function researchAxis(values:(number|null)[],line:number|null){const high=Math.max(1,line??0,...values.map(n=>n??0)),step=[1,2,5,10,20,25,50,100].find(n=>n>=high/4)??Math.ceil(high/4);return step*4;}
export function researchSample(player:Player,selection:ResearchSelection){
 return player.games.filter(g=>g.played&&g.minutes>0&&(selection.venue==='all'||g.home===(selection.venue==='home'))&&(selection.opponent==='all'||g.opponent===selection.opponent)&&g.minutes>=selection.minutes)
  .sort((a,b)=>b.date.localeCompare(a.date)||(b.gameId??'').localeCompare(a.gameId??'')).slice(0,selection.last||undefined);
}
export function researchSummary(player:Player,selection:ResearchSelection){const games=researchSample(player,selection),line=selection.line??player.lines[selection.market]??0;return {...summarizeGames(games,selection.market,line),games,line,minutes:games.length?games.reduce((n,g)=>n+g.minutes,0)/games.length:null};}
export function parseResearchSelection(q:URLSearchParams):ResearchSelection{
 const ids=[...new Set((q.get('players')??q.get('player')??'').split(',').filter(id=>/^\d{1,10}$/.test(id)))].slice(0,6),last=Number(q.get('last')??10),line=q.has('line')?Number(q.get('line')):null,season=Number(q.get('season'));
 return {players:ids,market:researchMarkets.includes(q.get('stat') as typeof researchMarkets[number])?q.get('stat') as Market:'points',last:[0,5,10,20].includes(last)?last:10,venue:['home','away'].includes(q.get('venue')??'')?q.get('venue') as 'home'|'away':'all',opponent:/^[A-Z]{3}$/.test(q.get('opponent')??'')?q.get('opponent')!:'all',minutes:Math.min(60,Math.max(0,Number(q.get('minutes'))||0)),line:line!==null&&Number.isFinite(line)&&line>=0&&line<=200?line:null,season:season>=2000&&season<=2100?season:null};
}
export function researchPath(selection:ResearchSelection){const q=new URLSearchParams({players:selection.players.join(','),stat:selection.market,last:String(selection.last)});if(selection.venue!=='all')q.set('venue',selection.venue);if(selection.opponent!=='all')q.set('opponent',selection.opponent);if(selection.minutes)q.set('minutes',String(selection.minutes));if(selection.line!==null)q.set('line',String(selection.line));if(selection.season)q.set('season',String(selection.season));return '/mesa?'+q;}
export function distribution(values:readonly(number|null)[],bins=8){const valid=values.filter((n):n is number=>n!==null&&Number.isFinite(n)),max=Math.max(1,...valid),step=(max+1)/bins;return Array.from({length:bins},(_,i)=>({from:i*step,to:(i+1)*step,n:valid.filter(v=>v>=i*step&&v<(i+1)*step).length}));}
export function blindCases(player:Player,results:TeamGame[]){
 const byId=new Map(results.map(g=>[g.id,g]));
 return player.games.filter(g=>g.gameId&&g.played&&g.minutes>0&&g.date<new Date().toISOString().slice(0,10)&&player.games.filter(p=>p.played&&p.minutes>0&&p.date<g.date).length>=5)
  .filter(g=>{const result=byId.get(g.gameId!);return result&&result.date===g.date&&(g.home?result.away:result.home)===g.opponent&&(!g.team||(g.home?result.home:result.away)===g.team);})
  .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12).map(g=>({id:g.gameId!,date:g.date,team:g.team??(g.home?byId.get(g.gameId!)!.home:byId.get(g.gameId!)!.away),opponent:g.opponent,home:g.home}));
}
export function blindPrior(player:Player,date:string){return player.games.filter(g=>g.played&&g.minutes>0&&g.date<date).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10).map(g=>({...g}));}
export function blindOutcome(game:Game,result:TeamGame){return {date:game.date,opponent:game.opponent,minutes:game.minutes,points:game.points,rebounds:game.rebounds,assists:game.assists,threes:game.threes,home:result.home,away:result.away,homeScore:result.homeScore,awayScore:result.awayScore};}
export type BlindOutcome=ReturnType<typeof blindOutcome>;
export function priorAverage(games:Game[],market:Market){const values=games.map(g=>value(g,market)).filter((n):n is number=>n!==null);return values.length?values.reduce((a,b)=>a+b,0)/values.length:null;}
