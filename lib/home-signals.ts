import type {Player} from './data';
import type {Market} from './analytics';
import type {CalendarGame} from './calendar-live';
import {activityWeight,impactScore,type HomeWindow} from './home-priority';
import {homeNextGame} from './workspace-home';
import {positionGroup,type PositionDefense} from './position-defense';
import {matchupGrade,type DefenseRank} from './team-defense';

export const signalMarkets=['points','rebounds','assists','threes'] as const;
export function homeStreaks(players:Player[],side:'over'|'under'='over',asOf?:string|null){
 return players.flatMap(player=>signalMarkets.flatMap(market=>{
  const stat=player.catalogStats?.[market],streak=stat?.streak;
  return stat?.line!=null&&streak&&streak.side===side&&streak.count>=3?[{player,market,line:stat.line,through:stat.lastGameDate,...streak}]:[];
 })).sort((a,b)=>(asOf?b.count*activityWeight(b.player,b.market,asOf)-a.count*activityWeight(a.player,a.market,asOf):b.count-a.count)||a.player.name.localeCompare(b.player.name,'es')||a.market.localeCompare(b.market)).filter((row,i,all)=>all.findIndex(other=>other.player.id===row.player.id)===i);
}
export function homeBaselineChanges(players:Player[],last:HomeWindow,direction:'up'|'down',asOf?:string|null){
 return players.flatMap(player=>{
  const rows=signalMarkets.flatMap(market=>{
   const stat=player.catalogStats?.[market],recent=stat?.windows?.[last],season=stat?.windows?.season;
   if(!recent||!season||recent.n!==last||season.n<Math.max(10,last+1)||recent.average==null||season.average==null||season.average<1)return [];
   const delta=(recent.average-season.average)/season.average;
   return Number.isFinite(delta)&&(direction==='up'?delta>=.15:delta<=-.15)?[{player,market,delta,recent,season}]:[];
  });
  return rows.sort((a,b)=>asOf?impactScore(b.player,b.market,b.recent.average!-b.season.average!,b.recent.n,asOf)-impactScore(a.player,a.market,a.recent.average!-a.season.average!,a.recent.n,asOf):Math.abs(b.delta)-Math.abs(a.delta)).slice(0,1);
 }).sort((a,b)=>(asOf?impactScore(b.player,b.market,b.recent.average!-b.season.average!,b.recent.n,asOf)-impactScore(a.player,a.market,a.recent.average!-a.season.average!,a.recent.n,asOf):Math.abs(b.delta)-Math.abs(a.delta))||a.player.name.localeCompare(b.player.name,'es'));
}
export type DefenseFeed={teams?:Record<string,DefenseRank[]>;positions?:PositionDefense};
export function defenseContext(player:Player,opponent:string,market:Market,total:DefenseFeed|null,positions:DefenseFeed|null){
 const group=positionGroup(player.position||player.profile?.position||''),specific=group?positions?.positions?.[group]?.[opponent]?.find(row=>row.metric===market):undefined;
 const eligible=(row:DefenseRank|undefined)=>row&&row.teams>=10&&row.games>=5&&row.rank>=1&&row.rank<=row.teams&&Number.isFinite(row.average);
 const usePosition=eligible(specific),rank=usePosition?specific:total?.teams?.[opponent]?.find(row=>row.metric===market);
 if(!rank||!eligible(rank))return null;
 return {rank,group:usePosition?group:null,grade:matchupGrade([rank],market,'over')};
}
export function homeMatchups(players:Player[],games:CalendarGame[],now:number,total:DefenseFeed|null,positions:DefenseFeed|null,minimum=6){
 return players.flatMap(player=>{
  const team=player.currentTeam??player.team,game=homeNextGame(games.filter(g=>g.status===1&&g.competition==='regular'),team,now);
  if(!game)return [];
  const opponent=game.home===team?game.away:game.home;
  return signalMarkets.flatMap(market=>{
   const stat=player.catalogStats?.[market],context=defenseContext(player,opponent,market,total,positions);
   return stat&&stat.n>=minimum&&stat.rate!=null&&stat.rate>=.6&&stat.line!=null&&context&&(context.rank.rank-1)/(context.rank.teams-1)>=.75?[{player,market,stat,game,opponent,...context}]:[];
  });
 }).sort((a,b)=>(b.rank.rank-1)/(b.rank.teams-1)-(a.rank.rank-1)/(a.rank.teams-1)||(b.stat.rate??0)-(a.stat.rate??0)||b.stat.n-a.stat.n).filter((row,i,all)=>all.findIndex(other=>other.player.id===row.player.id)===i);
}
