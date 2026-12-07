import {courtShot,type CourtPlay} from './court-playback';
export function momentSummary(plays:CourtPlay[],from:string,to:string){
 const a=plays.findIndex(p=>p.id===from),b=plays.findIndex(p=>p.id===to);if(a<0||b<a)return null;
 const selected=plays.slice(a,b+1),before=plays[a-1],last=plays[b],shots=selected.flatMap(p=>{const s=courtShot(p);return s?[s]:[];});
 return {from:plays[a],to:last,events:selected.length,away:before?last.awayScore-before.awayScore:null,home:before?last.homeScore-before.homeScore:null,attempts:shots.length,made:shots.filter(s=>s.made).length,threes:shots.filter(s=>s.value===3&&s.made).length};
}
