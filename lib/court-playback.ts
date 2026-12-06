import type {BoxData} from './live-boxscore';
import {classifyShot} from './match-player-shots';
export type CourtPlay=NonNullable<BoxData['context']>['plays'][number];
export type CourtSelection={id:string;plays:CourtPlay[]};
export function courtShot(play:CourtPlay){return play.shot===undefined?classifyShot(play.text,!!play.shotLocation||/\b(makes|misses)\b/i.test(play.text),play.pointsAdded??0):play.shot;}
export function playbackFrame(plays:CourtPlay[],selection:CourtSelection|null){
 if(!selection)return {plays,action:plays.at(-1),missing:false};
 const index=plays.findIndex(p=>p.id===selection.id),source=index<0?selection.plays:plays,end=source.findIndex(p=>p.id===selection.id);
 const frame=end<0?[]:source.slice(0,end+1);return {plays:frame,action:frame.at(-1),missing:index<0};
}
export function shootingAt(plays:CourtPlay[],throughId:string,athlete:string,value:1|2|3,team:string|null){
 const end=plays.findIndex(p=>p.id===throughId);if(end<0)return null;
 let made=0,attempts=0;const seen=new Set<string>();
 for(const p of plays.slice(0,end+1)){if(seen.has(p.id))continue;seen.add(p.id);if(p.athleteId!==athlete||(team&&p.team!==team))continue;const shot=courtShot(p);if(shot?.value===value){attempts++;if(shot.made)made++;}}
 return [made,attempts];
}

export function courtPlayLabel(play:CourtPlay):string{
 const shot=courtShot(play);if(shot)return (shot.value===1?'Tiro libre':shot.value===3?'Triple':'Doble')+' · '+(shot.made?'Convertido':'Fallado');
 const text=play.text.toLowerCase();
 if(/end of game/.test(text))return 'Fin del partido';
 if(/end of.*(quarter|period)/.test(text))return 'Fin del cuarto';
 if(/start of.*(quarter|period)/.test(text))return 'Inicio del cuarto';
 if(/timeout/.test(text))return 'Tiempo muerto';
 if(/enters the game|substitution/.test(text))return 'Cambio de jugador';
 if(/defensive rebound/.test(text))return 'Rebote defensivo';
 if(/offensive rebound/.test(text))return 'Rebote ofensivo';
 if(/rebound/.test(text))return 'Rebote';
 if(/turnover/.test(text))return 'Pérdida';
 if(/steal/.test(text))return 'Robo';
 if(/foul/.test(text))return 'Falta';
 if(/challenge|review/.test(text))return 'Revisión arbitral';
 if(/jump ball/.test(text))return 'Salto entre dos';
 return 'Jugada';
}
