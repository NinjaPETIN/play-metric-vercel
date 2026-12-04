import type {Calendar} from './nba-snapshot';
import {normalizeSearch,matchesPlayerSearch} from './player-search';
export function searchGames(games:Calendar['games'],query:string,now=new Date()){
 const term=normalizeSearch(query);if(term.length<2)return [];
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(now);
 const priority=(g:Calendar['games'][number])=>g.status===2?0:g.status===1&&g.date>=today?1:2;
 return games.filter(g=>matchesPlayerSearch(normalizeSearch([g.home,g.away,g.homeName,g.awayName,g.date].join(' ')),term)).sort((a,b)=>priority(a)-priority(b)||(priority(a)<2?a.date.localeCompare(b.date):b.date.localeCompare(a.date))||a.id.localeCompare(b.id)).slice(0,4);
}
