import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {notebookQuality} from '../lib/notebook-quality';
import {notebookShare,notebookSharedContext,parseNotebookView} from '../lib/notebook-view';
import {NotebookProspectiveStore,evaluateProspective} from '../lib/notebook-prospective';
import {NotebookStore} from '../lib/notebook-store';
import {notebookAction} from '../lib/notebook-action';
import type {NotebookPick} from '../lib/notebook';
import type {CalendarGame} from '../lib/calendar-live';
import type {Player} from '../lib/data';
const now=Date.parse('2026-12-29T20:00:00Z');
const pick={id:'0022600001:2544:points',version:'libreta-v1',player:{id:'2544',name:'Player',team:'LAL'},game:{id:'0022600001',home:'LAL',away:'BOS',startsAt:new Date(now+3600000).toISOString(),date:'2026-12-29'},projection:30,line:29.5,side:'over',average:28,market:'points',generatedAt:new Date(now).toISOString(),sourceAt:new Date(now-3600000).toISOString(),season:2026} as NotebookPick;
const fixture={...pick.game,status:3,competition:'regular'} as CalendarGame;
test('quality never equates an unavailable verification with no pending games',()=>{
 const report={checkedAt:new Date(now).toISOString(),status:'ready'};
 assert.equal(notebookQuality([],[],null,false,now).status,'unverified');
 assert.equal(notebookQuality([],[],report,true,now).status,'unverified');
 assert.equal(notebookQuality([],[],{...report,status:'partial'},false,now).status,'unverified');
 assert.equal(notebookQuality([fixture],[],report,false,now).status,'pending');
 assert.equal(notebookQuality([fixture],[{id:fixture.id}],report,false,now).status,'ready');
 assert.equal(notebookQuality([],[],{...report,checkedAt:new Date(now-3600000).toISOString()},false,now).status,'unverified');
});
test('share URLs expose only the reading controls; persisted view rejects unexpected IDs and bounds draft state',()=>{
 const url=new URL(notebookShare(pick),'https://statlane.test');
 assert.deepEqual([...url.searchParams.keys()],['player','date','market','line','side']);
 assert.equal(notebookSharedContext(url.search)?.line,'29.5');
 for(const bad of ['?player=2544&date=2026-02-30&market=points&line=30&side=over',url.search.replace('29.5','0.3')])assert.equal(notebookSharedContext(bad),null);
 const view=parseNotebookView({tab:'secret',active:'__proto__',day:'2026-02-30',limit:1000,query:'x'.repeat(300),drafts:{[pick.id]:{line:'30',side:'under'},bad:{line:'999',side:'x'}}})!;
 assert.equal(view.tab,'today');assert.equal(view.active,'');assert.equal(view.day,'');assert.equal(view.limit,49);assert.equal(view.query.length,60);assert.deepEqual(Object.keys(view.drafts),[pick.id]);
});
test('pins change only owned metadata, not frozen estimates or save times',async()=>{
 const db=createClient({url:'file::memory:'});await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');
 try{const store=new NotebookStore(db),original=await store.save('a',pick);assert.ok(notebookAction.safeParse({action:'pin',id:original.key,pinned:true}).success);await assert.rejects(()=>store.pin('b',original.key,true));await store.pin('a',original.key,true);const row=(await store.list('a'))[0];assert.equal(row.pinned,true);assert.deepEqual(row.pick,original.pick);assert.equal(row.savedAt,original.savedAt);await store.pin('a',original.key,false);assert.equal((await store.list('a'))[0].pinned,false);}finally{db.close();}
});
test('prospective registry is immutable, idempotent and refuses late, custom, stale or unverified forecasts',async()=>{
 const db=createClient({url:'file::memory:'});await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');
 const quality={status:'ready' as const,checkedAt:new Date(now).toISOString(),pending:[]};
 try{const store=new NotebookProspectiveStore(db);assert.equal((await store.capture([pick],{...quality,status:'unverified'},now)).recorded,0);
 assert.equal((await store.capture([{...pick,reference:'custom'},{...pick,generatedAt:new Date(now-600000).toISOString()}],quality,now)).recorded,0);
 assert.equal((await store.capture([pick],quality,now+3600000)).recorded,0);
 assert.equal((await store.capture([pick],quality,now)).recorded,1);
 await store.capture([{...pick,projection:999}],quality,now);const rows=await store.list(now);assert.equal(rows.length,1);assert.equal(rows[0].pick.projection,30);assert.equal(rows[0].capturedAt,new Date(now).toISOString());assert.equal((await store.list(now+61*86400000)).length,0);
 }finally{db.close();}
});
test('prospective evaluation requires actual pregame capture and exact final; never fills missing results',()=>{
 const record={pick,capturedAt:new Date(now).toISOString()},player={id:'2544',games:[{gameId:fixture.id,date:fixture.date,team:'LAL',opponent:'BOS',played:true,minutes:32,points:32}]} as Player;
 assert.equal(evaluateProspective([record],[player],[{...fixture,status:1}],[],2026).metrics.points.pending,1);
 const result=evaluateProspective([record],[player],[fixture],[],2026).metrics.points;
 assert.equal(result.n,1);assert.equal(result.mae,2);assert.equal(result.baselineMae,4);
 assert.equal(evaluateProspective([record],[],[fixture],[],2026).metrics.points.pending,1);
 assert.equal(evaluateProspective([record],[player],[{...fixture,startsAt:new Date(now-1).toISOString()}],[],2026).metrics.points.excluded,1);
 assert.equal(evaluateProspective([],[player],[fixture],[],2026).recorded,0);
});
