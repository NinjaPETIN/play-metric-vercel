import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groupBetSelections} from '../lib/bet-ticket-groups';
import {betProgress,type BetLeg,type BetTicketView} from '../lib/bet-tickets';

test('interleaved fixtures group by exact game id and preserve original settlement indices and readings',()=>{
 const game={id:'0022600001',season:2026,date:'2026-12-30',startsAt:null,home:'DEN',away:'LAL',competition:'regular' as const};
 const a:BetLeg={gameId:game.id,game,playerId:'1',playerName:'Player A',team:'DEN',market:'points',side:'over',line:24.5};
 // Same opponents on another date remain separate fixtures.
 const b:BetLeg={...a,playerId:'2',gameId:'0022600002',game:{...game,id:'0022600002',date:'2027-01-02'}};
 const c:BetLeg={...a,market:'rebounds',line:10.5};
 const legs=[a,b,c],progress=legs.map((leg,i)=>betProgress(leg,{state:'live',value:i+3,at:null}));
 const ticket:BetTicketView={id:'ticket',revision:1,title:'',savedAt:'',updatedAt:'',legs,progress};
 const groups=groupBetSelections(ticket);
 assert.deepEqual(groups.map(g=>g.selections.map(s=>s.index)),[[0,2],[1]]);
 assert.equal(groups[0].selections[1].progress,progress[2]);
 assert.equal(groups[1].selections[0].leg,b);
 assert.deepEqual(ticket.legs,[a,b,c]);
});
