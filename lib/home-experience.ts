import type {Player} from './data';
import type {CalendarGame} from './calendar-live';
import {homeGameDay} from './workspace-home';

export type HomeSource='explore'|'following'|'today';
export const homeBlocks={players:'Jugadores',changes:'Cambios para revisar',signals:'Señales del historial',leaders:'Líderes de la muestra',saved:'Retomar análisis',news:'Noticias NBA'} as const;
export type HomeBlockId=keyof typeof homeBlocks;
export type HomeBlockMode='normal'|'compact'|'less'|'hidden';
export type HomeLayout=Partial<Record<HomeBlockId,HomeBlockMode>>;
export function readHomeLayout(raw:string|null):HomeLayout{
 try{const value=JSON.parse(raw??'null');if(!value||typeof value!=='object'||Array.isArray(value))return {};return Object.fromEntries(Object.keys(homeBlocks).flatMap(id=>['compact','less','hidden'].includes(value[id])?[[id,value[id]]]:[]));}catch{return {};}
}
const currentTeam=(p:Player)=>p.currentTeam===undefined?p.team:p.currentTeam;
export function homeSourcePlayers(players:Player[],source:HomeSource,games:CalendarGame[],now:number,watch:{players:string[];teams:string[]}){
 if(source==='explore')return players;
 if(source==='following'){const ids=new Set(watch.players),teams=new Set(watch.teams);return players.filter(p=>ids.has('nba:'+p.id)||teams.has(currentTeam(p)??''));}
 if(!now)return [];
 const today=new Date(now).toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),teams=new Set(games.filter(g=>homeGameDay(g)===today).flatMap(g=>[g.home,g.away]));
 return players.filter(p=>teams.has(currentTeam(p)??''));
}
export type SignalQuality={minutes:number;games:number};
export function readSignalQuality(raw:string|null):SignalQuality{
 try{const value=JSON.parse(raw??'null');return {minutes:[0,15,25].includes(value?.minutes)?value.minutes:0,games:[0,5,10].includes(value?.games)?value.games:5};}catch{return {minutes:0,games:5};}
}
export function signalQuality(player:Player,market:string,quality:SignalQuality,n?:number){
 const stat=player.catalogStats?.[market as keyof NonNullable<Player['catalogStats']>];
 return !!stat&&(n??stat.n)>=quality.games&&(!quality.minutes||(stat.windows?.['10']?.minutesAverage??stat.minutesAverage)!=null&&(stat.windows?.['10']?.minutesAverage??stat.minutesAverage??0)>=quality.minutes);
}
