import type {NotebookPick} from './notebook';
import {notebookEstimate} from './notebook';
import {betName} from './bet-tickets';
import type {Player} from './data';
import type {Calendar,TeamGame} from './nba-snapshot';
import type {PlayerInjury} from './player-injuries';
import type {ReadingObservation} from './reading-journal';
import type {BoxFeed} from './live-boxscore';
export function readingObservation(pick:NotebookPick,source:{players:Player[];teamGames:TeamGame[];fetchedAt:string;dataStale?:boolean}|null,calendar:Calendar,injuries:{players:PlayerInjury[];fetchedAt:string}|null,verified:boolean,box:BoxFeed|null=null,now=Date.now()):ReadingObservation{
 const fixture=calendar.games.find(g=>g.id===pick.game.id&&g.home===pick.game.home&&g.away===pick.game.away&&g.date===pick.game.date),player=source?.players.find(p=>p.id===pick.player.id),record=player?.games.find(g=>g.gameId===pick.game.id&&g.date===pick.game.date&&(g.team??(g.home?pick.game.home:pick.game.away))===pick.player.team&&g.home===(pick.player.team===pick.game.home)&&g.opponent===(g.home?pick.game.away:pick.game.home));
 const final=source?.teamGames.find(g=>g.id===pick.game.id&&g.date===pick.game.date&&g.home===pick.game.home&&g.away===pick.game.away),scheduled=fixture?.status===1&&!/postpon|cancel|suspend|posterg/i.test(fixture.statusText)&&!!fixture.startsAt&&Date.parse(fixture.startsAt)>now,history=player?.games.filter(g=>g.played&&Number.isFinite(g.minutes)&&g.minutes>0&&g.date<pick.game.date&&g.gameId!==pick.game.id).sort((a,b)=>b.date.localeCompare(a.date))??[],estimate=scheduled?notebookEstimate(history,pick.market,pick.player.team===pick.game.home?pick.game.away:pick.game.home):null;
 const result:ReadingObservation={participation:final&&record?(record.played?'played':'dnp'):'unknown',at:new Date(now).toISOString(),sourceAt:source?.fetchedAt??null,phase:final?'final':scheduled?'scheduled':fixture?.status===2?'live':'review',verified:verified&&!source?.dataStale&&(!!fixture||!!final&&!!record),value:final&&record?.played?record[pick.market]:null,minutes:final&&record?.played?record.minutes:null,attempts:final&&record?.played?record.fieldGoalsAttempted??null:null,threeAttempts:final&&record?.played?record.threeAttempts??null:null,projection:estimate?.projection??null,projectedMinutes:estimate?.minutes??null,availability:injuries?.players.find(p=>p.playerId===pick.player.id)?.status??null,availabilityKnown:!!injuries};
 if(final&&fixture?.status===3&&(fixture.homeScore!==final.homeScore||fixture.awayScore!==final.awayScore)){result.verified=false;result.value=null;result.minutes=null;}
 const game=box?.data?.game,age=now-Date.parse(box?.fetchedAt??''),exact=game&&fixture&&game.nbaId===pick.game.id&&game.home===pick.game.home&&game.away===pick.game.away&&game.startsAt===fixture.startsAt,people=box?.data?.teams.find(t=>t.code===pick.player.team)?.players.filter(p=>betName(p.name)===betName(pick.player.name))??[];
 if(exact&&box?.status==='ready'&&age>=-5000&&(game.state==='final'||age<=90000)&&people.length===1&&(!final||game.state==='final')){
  const p=people[0],pair=(v:string|null,n:number)=>{const m=/^(\d+)-(\d+)$/.exec(v??'');return m?Number(m[n+1]):null;},mins=/^(\d+)(?::(\d{2}))?$/.exec(p.minutes??'');
  result.participation=p.didNotPlay?'dnp':'played';result.phase=game.state==='final'?'final':'live';result.verified=true;result.sourceAt=box.fetchedAt;result.value=p.didNotPlay?null:pick.market==='threes'?pair(p.threes,0):p[pick.market];result.minutes=p.didNotPlay||!mins?null:Number(mins[1])+Number(mins[2]??0)/60;result.attempts=p.didNotPlay?null:pair(p.fieldGoals,1);result.threeAttempts=p.didNotPlay?null:pair(p.threes,1);
 }
 if(!result.verified){result.value=null;result.minutes=null;result.attempts=null;result.threeAttempts=null;result.projection=null;result.projectedMinutes=null;}
 return result;
}
