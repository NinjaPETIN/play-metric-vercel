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
 if(!before)return false;
 const key=snapshot=>JSON.stringify({players:snapshot.players.map(p=>({...p,games:[...p.games].sort((a,b)=>String(a.gameId??a.date).localeCompare(String(b.gameId??b.date)))})).sort((a,b)=>a.id-b.id),teamGames:[...(snapshot.teamGames??[])].sort((a,b)=>a.id.localeCompare(b.id))},(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))):value);
 return key(before)===key(after);
}

export function missingFinals(calendar,seen,startDate,endDate){
 return calendar.games.filter(g=>g.status===3&&g.date>=startDate&&g.date<=endDate&&!seen.has(g.id));
}
