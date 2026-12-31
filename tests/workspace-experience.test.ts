import {test} from 'node:test';
import assert from 'node:assert/strict';
import {savedBrowserPath} from '../lib/browser-visit';
import {activityChanges,readActivity,type ActivitySnapshot} from '../lib/workspace-activity';
import {ticketFingerprint,ticketOverview,orderTickets} from '../lib/ticket-experience';
import {notebookPerformance} from '../lib/notebook-experience';
import {betProgress,type BetLeg,type BetTicketView} from '../lib/bet-tickets';
import type {NotebookSaved} from '../lib/notebook';
test('clean browser entries recover only bounded canonical same-section filters; explicit links remain independent',()=>{
 const now=Date.now(),raw=(url:string,at=now)=>JSON.stringify({url,at,limit:80,selected:['2544'],compact:true,scroll:560});
 assert.equal(savedBrowserPath(raw('/explorar?stat=rebounds&last=5&q=James&evil=1'),'catalog',now),'/explorar?stat=rebounds&last=5&q=James');
 for(const url of ['https://evil.test/explorar','//evil.test','/mesa?players=2544','/explorar/../cuenta'])assert.equal(savedBrowserPath(raw(url),'catalog',now),null);
 assert.equal(savedBrowserPath(raw('/explorar',now-31*60000),'catalog',now),null);
 assert.equal(savedBrowserPath('broken','catalog',now),null);
});
test('activity establishes a baseline, notifies only eligible transitions, and rejects unsafe or expired history',()=>{
 const a:ActivitySnapshot={id:'0022600001',kind:'games',state:'scheduled',notify:false,text:'LAL vs. BOS comenzó',href:'/partidos/0022600001'},b={...a,state:'live',notify:true};
 assert.equal(activityChanges(null,[b]).length,0);assert.equal(activityChanges([a],[a]).length,0);assert.equal(activityChanges([a],[b]).length,1);assert.equal(activityChanges([b],[{...b,state:'final',notify:false}]).length,0);
 const valid=activityChanges([a],[b],100);assert.deepEqual(readActivity(JSON.stringify([...valid,{...valid[0],href:'https://evil.test'}]),200),valid);assert.equal(readActivity(JSON.stringify(valid),8*86400000).length,0);
});
test('ticket duplicates are independent of leg order and summaries exclude final legs without mutating tickets',()=>{
 const game={id:'0022600001',season:2026,date:'2026-12-30',startsAt:null,home:'DEN',away:'LAL',competition:'regular' as const};
 const leg:BetLeg={gameId:game.id,game,playerId:'2544',playerName:'LeBron James',team:'LAL',market:'points',side:'over',line:24.5},other={...leg,market:'rebounds' as const,line:10.5};
 assert.equal(ticketFingerprint([leg,other]),ticketFingerprint([other,leg]));assert.notEqual(ticketFingerprint([leg]),ticketFingerprint([{...leg,side:'under'}]));
 const ticket=(state:'live'|'final'|'scheduled',value:number|null,id:string):BetTicketView=>({id,revision:1,title:'',savedAt:id,updatedAt:'',legs:[leg],progress:[betProgress(leg,{state,value,at:null})]});
 const rows=[ticket('final',30,'c'),ticket('scheduled',null,'b'),ticket('live',18,'a')];assert.deepEqual(orderTickets(rows).map(t=>t.id),['a','b','c']);assert.equal(rows[0].id,'c');assert.deepEqual(ticketOverview(rows),{active:2,pending:2,games:1,closed:1});
});
test('notebook accuracy uses verified final outcomes and preserves the original projection',()=>{
 const row={pick:{projection:20},result:{status:'won',value:24},verification:'ready'} as NotebookSaved;
 const stats=notebookPerformance([row,{...row,result:{status:'lost',value:18}},{...row,verification:'unverified'},{...row,result:{status:'live',value:40}},{...row,result:{status:'void',value:0}}]);assert.deepEqual(stats,{n:2,mae:3,bias:1});assert.equal(row.pick.projection,20);
});
