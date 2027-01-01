import {courtShot,type CourtPlay} from './court-playback';

export function courtAction(plays:CourtPlay[],teams:readonly string[]){
 const play=plays.at(-1);if(!play)return null;
 const kind=/\brebound\b/i.test(play.text)?'rebound':/\bturnover\b/i.test(play.text)?'turnover':/\bsteals?\b/i.test(play.text)?'steal':null;
 if(!kind)return null;
 const team=play.team&&teams.includes(play.team)?play.team:null;
 let basketTeam:string|null=null;
 if(team){
  if(kind==='turnover'||kind==='rebound'&&/\boffensive\b/i.test(play.text))basketTeam=team;
  else if(kind==='steal'||kind==='rebound'&&/\bdefensive\b/i.test(play.text))basketTeam=teams.find(code=>code!==team)??null;
  else if(kind==='rebound'){
   const prior=plays.slice(Math.max(0,plays.length-9),-1).findLast(action=>action.period===play.period&&!!courtShot(action));
   basketTeam=prior?.team&&teams.includes(prior.team)?prior.team:null;
  }
 }
 return {play,kind,basketTeam,location:basketTeam?play.playLocation??null:null};
}
