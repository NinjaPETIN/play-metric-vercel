import test from 'node:test';
import assert from 'node:assert/strict';
import {assertReconciled,unchangedSnapshot,missingFinals} from '../collector/reconciliation.mjs';
const row={id:1,name:'Player',team:'BOS',game:{gameId:'0022601205',points:20,rebounds:5,minutes:30}};
const update={teamGame:{id:'0022601205',date:'2026-12-08',home:'BOS',away:'ATL',homeScore:111,awayScore:97},players:[row]};
const snapshot=()=>({fetchedAt:'2026-12-09T00:00:00Z',players:[{id:1,name:'Player',team:'BOS',games:[{...row.game}]}],teamGames:[{...update.teamGame}]});
test('read-back verifies actual player games and final scores, not just metadata',()=>{
 assert.doesNotThrow(()=>assertReconciled(snapshot(),[update]));
 const score=snapshot();score.teamGames[0].homeScore=110;assert.throws(()=>assertReconciled(score,[update]));
 const player=snapshot();player.players[0].games[0].points=19;assert.throws(()=>assertReconciled(player,[update]));
 const missing=snapshot();missing.players=[];assert.throws(()=>assertReconciled(missing,[update]));
});
test('repeated runs skip unchanged data and still import statistical corrections',()=>{
 const before=snapshot(),after={...snapshot(),fetchedAt:'2026-12-10T00:00:00Z'};assert.equal(unchangedSnapshot(before,after),true);
 after.players[0].games[0].rebounds++;assert.equal(unchangedSnapshot(before,after),false);assert.equal(unchangedSnapshot(null,after),false);
});
test('a missing earlier final is detected even if a newer game was processed; live and future games stay out',()=>{
 const final={...update.teamGame,status:3};const calendar={games:[final,{...final,id:'0022601206',date:'2026-12-07'},{...final,id:'0022601207',status:2},{...final,id:'0022601208',date:'2026-12-11'}]};
 assert.deepEqual(missingFinals(calendar,new Set([final.id]),'2026-12-06','2026-12-10').map((g:{id:string})=>g.id),['0022601206']);
});

test('persisted field order and database record order do not trigger redundant imports',()=>{
 const before=snapshot(),after=snapshot();after.players[0].games[0]=Object.fromEntries(Object.entries(row.game).reverse()) as typeof row.game;
 assert.equal(unchangedSnapshot(before,after),true);
});
