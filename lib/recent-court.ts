import type {BoxData} from './live-boxscore';
import {classifyShot} from './match-player-shots';
import {courtAction} from './court-action';
type Play=NonNullable<BoxData['context']>['plays'][number];
export function recentCourt(plays:Play[],teams:readonly string[]){
 // Source order preserves the order of events sharing the same clock.
 const action=plays.at(-1);
 const timeout=!!action&&/\btime[\s-]?out\b/i.test(action.text)&&!/\b(violation|technical)\b/i.test(action.text);
 const current=action&&!timeout?(action.shot===undefined?classifyShot(action.text,/\b(makes|misses)\b/i.test(action.text),action.pointsAdded??0):action.shot):null;
 const shot=current&&action?{play:action,...current}:null;
 return {action,timeout,timeoutTeam:timeout&&action?.team&&teams.includes(action.team)?action.team:null,shot,activity:!shot&&!timeout?courtAction(plays,teams):null};
}

