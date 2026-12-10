// Compare actual persisted games, not just a refreshed timestamp or latest date.
export function assertReconciled(snapshot,updates){
 const teams=new Map((snapshot?.teamGames??[]).map(g=>[g.id,g]));
 const players=new Map((snapshot?.players??[]).map(p=>[p.id,new Map(p.games.map(g=>[g.gameId,g]))]));
 for(const update of updates){
  const saved=teams.get(update.teamGame.id);
  if(!saved||Object.entries(update.teamGame).some(([k,v])=>saved[k]!==v))throw Error('Resultado no persistido: '+update.teamGame.id);
  for(const row of update.players){const game=players.get(row.id)?.get(row.game.gameId);if(!game||Object.entries(row.game).some(([k,v])=>game[k]!==v))throw Error('Estadísticas no persistidas: '+update.teamGame.id+'/'+row.id);}
 }
}

export function unchangedSnapshot(before,after){
 // Generation metadata changes even on a no-op. Compare the actual records.
 return !!before&&JSON.stringify({players:before.players,teamGames:before.teamGames??[]})===JSON.stringify({players:after.players,teamGames:after.teamGames??[]});
}

export function missingFinals(calendar,seen,startDate,endDate){
 return calendar.games.filter(g=>g.status===3&&g.date>=startDate&&g.date<=endDate&&!seen.has(g.id));
}
