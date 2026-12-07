import {loadPlayerDashboard,loadDashboard} from './provider';
import {teammateSplits} from './teammate-splits';
import {eliteSample,type EliteConfig} from './elite-library';
import type {Player} from './data';
import type {Competition} from './competitions';
type Dataset={players:Player[];fetchedAt:string};
export function createEliteResolver(read:(id:string,season:number,competition:Competition,all:boolean)=>Promise<Dataset>=loadPlayerDashboard){
 const histories=new Map<string,Promise<Dataset>>(),mates=new Map<string,Promise<string[]>>();
 return async(config:EliteConfig)=>{
  const cacheKey=[config.playerId,config.season,config.competition,config.history].join(':');let request=histories.get(cacheKey);if(!request){request=read(config.playerId,config.season,config.competition,config.history==='all');histories.set(cacheKey,request);}const data=await request,person=data.players.find(p=>p.id===config.playerId);if(!person)throw Error('El jugador no tiene un historial disponible en esta temporada.');
  const team=config.team??person.currentTeam??person.team;
  const companion=async(id:string,mode:'with'|'without')=>{if(!id)return undefined;if(!team||!(person.currentTeam===team||person.team===team||person.games.some(g=>g.team===team)))throw Error('El equipo no pertenece al historial de este jugador.');const k=[config.playerId,id,team,config.season,config.competition,mode].join(':');let p=mates.get(k);if(!p){p=loadDashboard(config.season,config.competition,true).then(source=>{const split=teammateSplits(source.players,source.teamGames,team).compare(config.playerId,id,true);if(!split)throw Error('No hay historial verificado para el compañero elegido.');return split[mode].gameIds??[];});mates.set(k,p);}return p;};
  const [ids,variantIds]=await Promise.all([companion(config.teammate,config.teammateMode),companion(config.variant?.teammate??'',config.variant?.mode??'without')]);
  return {person,sample:eliteSample(person.games,config,typeof data.fetchedAt==='string'&&Number.isFinite(Date.parse(data.fetchedAt))?data.fetchedAt:null,ids,variantIds)};
 };
}
