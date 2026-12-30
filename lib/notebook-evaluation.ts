import type {Player} from './data';
import type {TeamGame} from './nba-snapshot';
import {notebookEstimate,notebookGameTeam,notebookMarkets,notebookVersion,type NotebookMarket} from './notebook';
import {rankTeamDefense} from './team-defense';

type Scores={n:number;absolute:number;squared:number;signed:number;baseline:number};
const zero=():Scores=>({n:0,absolute:0,squared:0,signed:0,baseline:0});
const round=(n:number)=>Math.round(n*100)/100;
export type NotebookEvaluation={version:string;from:string|null;through:string|null;days:number;players:number;calculatedAt:string;sourceAt:string;metrics:Record<NotebookMarket,{n:number;mae:number|null;rmse:number|null;bias:number|null;baselineMae:number|null}>};

// Rolling-origin evaluation: every target date gets its own earlier-only defense
// and player history. Current rosters, lines and injury reports are never inputs.
export function evaluateNotebook(players:Player[],completed:TeamGame[],sourceAt:string,now=Date.now()):NotebookEvaluation{
 const today=new Date(now).toISOString().slice(0,10);
 const finals=completed.filter(g=>g.date<today),dates=[...new Set(finals.map(g=>g.date))].sort().slice(-12),allFixtures=new Map(finals.map(g=>[g.id,g]));
 const sums=Object.fromEntries(notebookMarkets.map(m=>[m,zero()])) as Record<NotebookMarket,Scores>,used=new Set<string>(),seen=new Set<string>();
 let first:string|null=null,last:string|null=null,days=0;
 for(const date of dates){
  const priorPlayers=players.map(p=>({...p,games:p.games.filter(g=>g.played&&Number.isFinite(g.minutes)&&g.minutes>0&&g.date<date).map(g=>{const fixture=g.gameId?allFixtures.get(g.gameId):undefined;return !g.team&&fixture?.date===g.date?{...g,team:notebookGameTeam(g,fixture)}:g;}).sort((a,b)=>b.date.localeCompare(a.date))}));
  const defense=rankTeamDefense(finals.filter(g=>g.date<date),priorPlayers),fixtures=new Map(finals.filter(g=>g.date===date).map(g=>[g.id,g]));
  let tested=false;
  for(let i=0;i<players.length;i++){
   const history=priorPlayers[i].games;
   if(history.length<8||Date.parse(date)-Date.parse(history[0].date)>14*86400000)continue;
   for(const game of players[i].games){
    if(game.date!==date||!game.gameId||!game.played||!Number.isFinite(game.minutes)||game.minutes<=0)continue;
    const fixture=fixtures.get(game.gameId),team=fixture?notebookGameTeam(game,fixture):undefined;
    if(!fixture||!team||![fixture.home,fixture.away].includes(team)||game.opponent!==(fixture.home===team?fixture.away:fixture.home))continue;
    const key=players[i].id+':'+game.gameId;if(seen.has(key))continue;seen.add(key);
    for(const market of notebookMarkets){
     const actual=game[market],estimate=notebookEstimate(history,market,game.opponent,defense);
     if(!estimate||!Number.isFinite(actual)||actual<0)continue;
     const score=sums[market],difference=estimate.projection-actual;
     score.n++;score.absolute+=Math.abs(difference);score.squared+=difference*difference;score.signed+=difference;score.baseline+=Math.abs(estimate.average-actual);
     used.add(players[i].id);tested=true;
    }
   }
  }
  if(tested){first??=date;last=date;days++;}
 }
 return {version:notebookVersion,from:first,through:last,days,players:used.size,sourceAt,calculatedAt:new Date(now).toISOString(),metrics:Object.fromEntries(notebookMarkets.map(m=>{const s=sums[m];return [m,{n:s.n,mae:s.n?round(s.absolute/s.n):null,rmse:s.n?round(Math.sqrt(s.squared/s.n)):null,bias:s.n?round(s.signed/s.n):null,baselineMae:s.n?round(s.baseline/s.n):null}];})) as NotebookEvaluation['metrics']};
}
