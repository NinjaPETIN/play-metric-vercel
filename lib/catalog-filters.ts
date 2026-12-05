import {markets,type Market} from './analytics';
export type CatalogFilters={team:string;venue:string;opponent:string;minMinutes:number;minGames:number;minRate:number;minLine:number;maxLine:number;market:Market|'all';windowSize:number;side:'over'|'under';sort:string};
export const defaultCatalogFilters:CatalogFilters={team:'all',venue:'all',opponent:'all',minMinutes:0,minGames:1,minRate:0,minLine:0,maxLine:200,market:'all',windowSize:10,side:'over',sort:'rate'};
export type CatalogFilterKey=keyof CatalogFilters|'lineRange'|'query';
export function activeCatalogFilters(filters:CatalogFilters,query=''):{key:CatalogFilterKey;label:string}[]{
 const chips:{key:CatalogFilterKey;label:string}[]=[],add=(key:CatalogFilterKey,label:string)=>chips.push({key,label});
 if(query.trim())add('query','Búsqueda: '+query.trim());
 if(filters.market!=='all')add('market',markets[filters.market]);
 if(filters.windowSize!==10)add('windowSize',filters.windowSize?'Últimos '+filters.windowSize+' partidos':'Temporada completa');
 if(filters.side==='under')add('side','Menos de la línea');
 if(filters.team!=='all')add('team','Equipo: '+filters.team);
 if(filters.venue!=='all')add('venue',filters.venue==='home'?'Local':'Visitante');
 if(filters.opponent!=='all')add('opponent','Rival: '+filters.opponent);
 if(filters.minMinutes>0)add('minMinutes','Minutos ≥ '+filters.minMinutes);
 if(filters.minGames!==1)add('minGames','Muestra ≥ '+filters.minGames+' PJ');
 if(filters.minRate>0)add('minRate','Frecuencia ≥ '+filters.minRate+'%');
 if(filters.minLine>0||filters.maxLine<200)add('lineRange','Línea: '+filters.minLine.toLocaleString('es-AR')+'–'+filters.maxLine.toLocaleString('es-AR'));
 if(filters.sort!=='rate')add('sort','Orden: '+(filters.sort==='name'?'nombre':'promedio'));
 return chips;
}
export function clearCatalogFilter(filters:CatalogFilters,key:Exclude<CatalogFilterKey,'query'>):CatalogFilters{
 return key==='lineRange'?{...filters,minLine:defaultCatalogFilters.minLine,maxLine:defaultCatalogFilters.maxLine}:{...filters,[key]:defaultCatalogFilters[key]};
}
