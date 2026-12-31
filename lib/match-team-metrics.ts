import type {BoxData} from './live-boxscore';
type Team=BoxData['teams'][number];
export function teamMetric(team:Team,key:'points'|'rebounds'|'assists'|'steals'|'blocks'|'turnovers'){
 const players=team.players.filter(p=>!p.didNotPlay);
 return players.length&&players.every(p=>p[key]!==null)?players.reduce((sum,p)=>sum+p[key]!,0):null;
}
export function teamShooting(team:Team,key:'fieldGoals'|'threes'|'freeThrows'){
 const players=team.players.filter(p=>!p.didNotPlay);if(!players.length)return null;
 let made=0,attempts=0;
 for(const p of players){const match=/^(\d{1,3})-(\d{1,3})$/.exec(p[key]??'');if(!match||Number(match[1])>Number(match[2]))return null;made+=Number(match[1]);attempts+=Number(match[2]);}
 return {made,attempts,rate:attempts?made/attempts*100:null};
}
