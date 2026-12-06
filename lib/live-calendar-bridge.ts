import type {Calendar} from './nba-snapshot';
import {linkLiveCalendar,type LiveGame} from './live-scores';
import {teamIds} from './team-logo-url';

// Add current provider events missing from the import without changing historical games.
export function bridgeLiveCalendar(calendar:Calendar|null,games:LiveGame[],now=Date.now()):Calendar|null{
 const recent=games.filter(g=>Math.abs(Date.parse(g.startsAt)-now)<=48*3600000);
 const additions=linkLiveCalendar(recent,calendar).filter(g=>g.nbaId?.startsWith('espn-')&&teamIds[g.home]&&teamIds[g.away]).map(g=>({
  id:g.nbaId!,date:new Date(g.startsAt).toLocaleDateString('en-CA',{timeZone:'America/New_York'}),startsAt:g.startsAt,
  home:g.home,away:g.away,homeId:teamIds[g.home],awayId:teamIds[g.away],homeName:g.homeName,awayName:g.awayName,
  status:g.state==='final'?3:g.state==='live'?2:1,statusText:g.detail,homeScore:g.homeScore,awayScore:g.awayScore,
  competition:'regular' as const,
 }));
 if(!calendar&&!additions.length)return null;
 const first=recent[0],date=first?new Date(first.startsAt):new Date(now);
 const season=calendar?.season??date.getUTCFullYear()-(date.getUTCMonth()<8?1:0);
 const ids=new Set(additions.map(g=>g.id));
 return {...calendar,source:'nba_api',scoreSource:'ESPN',season,fetchedAt:calendar?.fetchedAt??new Date(now).toISOString(),games:[...(calendar?.games??[]).filter(g=>!ids.has(g.id)),...additions]};
}
