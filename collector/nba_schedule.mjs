import {nbaTeams,teamCode} from './free_source.mjs';

// Refresh fixtures before reconciling ESPN events. Never manufacture NBA IDs.
export function normalizeSchedule(raw,season,previous,now=new Date().toISOString()){
 const schedule=raw?.leagueSchedule;
 if(schedule?.seasonYear!==`${season}-${String(season+1).slice(-2)}`||!Array.isArray(schedule.gameDates))throw Error('Temporada del calendario NBA no válida');
 const games=new Map((previous?.games??[]).filter(g=>/^\d{10}$/.test(g.id)).map(g=>[g.id,g]));
 const seen=new Set();let accepted=0;
 for(const day of schedule.gameDates)for(const g of day.games??[]){
  const id=String(g.gameId??'');if(!/^00[1246]\d{7}$/.test(id))continue;
  if(seen.has(id))throw Error('Partido duplicado en calendario NBA');seen.add(id);
  const home=g.homeTeam,away=g.awayTeam;if(!home?.teamId||!away?.teamId)continue; // Undecided future fixtures.
  const h=teamCode(home.teamTricode),a=teamCode(away.teamTricode);
  if(!nbaTeams.has(h)||!nbaTeams.has(a)){if(id[2]==='1')continue;throw Error('Equipo NBA no reconocido');}
  const code=String(g.gameCode??'').match(/^(\d{4})(\d{2})(\d{2})\//),date=code?`${code[1]}-${code[2]}-${code[3]}`:'';
  if(!date||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||Number(date.slice(0,4))<season||Number(date.slice(0,4))>season+1)throw Error('Fecha NBA no válida');
  const status=Number(g.gameStatus);if(![1,2,3].includes(status))throw Error('Estado NBA no válido');
  const competition=id[2]==='1'?'preseason':id[2]==='4'?'playoffs':'regular';
  const old=games.get(id);if(old&&(old.home!==h||old.away!==a||old.competition!==competition||old.status===3&&old.date!==date))throw Error('El calendario NBA cambió la identidad de un partido');
  const startsAt=g.gameDateTimeUTC&&Number.isFinite(Date.parse(g.gameDateTimeUTC))&&!g.gameDateTimeUTC.startsWith('1900')?new Date(g.gameDateTimeUTC).toISOString():null;
  const score=t=>{const n=Number(t.score);if(!Number.isInteger(n)||n<0)throw Error('Marcador NBA no válido');return n;};
  const next={id,date,startsAt,home:h,away:a,homeId:Number(home.teamId),awayId:Number(away.teamId),homeName:`${home.teamCity} ${home.teamName}`.trim(),awayName:`${away.teamCity} ${away.teamName}`.trim(),status,statusText:String(g.gameStatusText??''),homeScore:status>1?score(home):null,awayScore:status>1?score(away):null,competition};
  games.set(id,old?.status===3&&status<3?old:next);accepted++;
 }
 if(!accepted||games.size>2500)throw Error('Calendario NBA vacío o excedido');
 return {source:'nba_api',season,fetchedAt:now,games:[...games.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))};
}

export function recoveryDays(lastGameDate,now=new Date()){
 const days=Number.isFinite(Date.parse(lastGameDate))?Math.floor((now.getTime()-Date.parse(lastGameDate))/86400000)+1:5;
 return Math.max(5,Math.min(14,days));
}

export async function refreshSchedule(previous,fetchJson){
 const season=previous.season,errors=[];
 for(const url of [`https://stats.nba.com/stats/scheduleleaguev2?LeagueID=00&Season=${season}-${String(season+1).slice(-2)}`,'https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json']){
  try{return normalizeSchedule(await fetchJson(url),season,previous);}catch(e){errors.push(e.message);}
 }
 throw Error('No se pudo actualizar el calendario oficial NBA: '+errors.join('; '));
}
