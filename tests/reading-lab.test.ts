import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {findComparableGames,minuteScenario,registeredGap} from '../lib/comparable-lab';
import {reviewReading,compactReadingEvents,type ReadingObservation} from '../lib/reading-journal';
import {ReadingJournalStore} from '../lib/reading-journal-store';
import {NotebookStore} from '../lib/notebook-store';
import type {NotebookPick} from '../lib/notebook';
import type {Game} from '../lib/analytics';
import {socialReadingMetrics} from '../lib/social-reading-summary';
const base:Game={gameId:'0022600001',team:'LAL',date:'2026-12-20',home:true,opponent:'BOS',played:true,minutes:30,points:20,rebounds:8,assists:5,threes:2};
const pick={id:'0022600001:2544:points',line:24.5,side:'over',projection:28,minutes:32,game:{startsAt:'2026-12-30T20:00:00Z'},availability:null} as NotebookPick;
const observation:ReadingObservation={at:'2026-12-30T15:00:00Z',sourceAt:'2026-12-30T14:59:00Z',phase:'scheduled',verified:true,value:null,minutes:null,attempts:null,threeAttempts:null,projection:25,projectedMinutes:28,availability:null,availabilityKnown:true};
test('comparables exclude future, duplicate, absent and unplayed data and explain each matching criterion',()=>{
 const before=structuredClone(base),calendar=[{id:base.gameId!,date:base.date,home:'LAL',away:'BOS'},{id:'0022600000',date:'2026-12-19',home:'DEN',away:'LAL'}];assert.equal(registeredGap(base,calendar),1);assert.equal(registeredGap({...base,team:undefined},calendar),null);
 const rows=findComparableGames([base,{...base},{...base,gameId:'0022600002',date:'2027-01-01',points:1000},{...base,gameId:'0022600003',played:false},{...base,gameId:'0022600004',minutes:12}],calendar,'points',{date:'2026-12-21',minutes:31,tolerance:3,venue:'home',opponent:'BOS',gap:'consecutive'});
 assert.equal(rows.length,1);assert.equal(rows[0].delta,1);assert.ok(rows[0].reasons.includes('Mismo rival'));assert.deepEqual(base,before);
 assert.equal(findComparableGames([base],[],'steals',{date:'2026-12-21',minutes:30,tolerance:3,venue:'all',opponent:'all',gap:'all'}).length,0);
});
test('minute scenarios weight observed production by total minutes and do not manufacture small-sample estimates',()=>{
 const rows=Array.from({length:5},(_,i)=>({...base,minutes:i?30:10,points:i?30:20}));const projected=minuteScenario(rows,'points',32);assert.equal(projected.n,5);assert.equal(projected.estimate,140/130*32);assert.ok(projected.range);assert.equal(minuteScenario(rows.slice(0,4),'points',32).estimate,null);assert.equal(minuteScenario(rows,'steals',32).estimate,null);assert.equal(minuteScenario(rows,'points',NaN).estimate,null);
});
test('conditions distinguish pregame estimates, live uncertainty, final minutes and unavailable reports',()=>{
 const rules={minMinutes:30,availability:true};assert.equal(reviewReading(pick,rules,observation).state,'review');assert.equal(reviewReading(pick,rules,{...observation,phase:'live',minutes:12}).state,'unknown');assert.equal(reviewReading(pick,rules,{...observation,phase:'final',minutes:35,availabilityKnown:false}).state,'unknown');assert.equal(reviewReading(pick,rules,{...observation,phase:'final',minutes:35}).state,'unchanged');assert.equal(reviewReading(pick,rules,{...observation,phase:'final',minutes:35,availability:'Fuera'}).state,'review');assert.equal(reviewReading(pick,rules,{...observation,verified:false}).state,'unknown');
});
test('journal is private, bounded, conflict-aware and cannot restore a removed notebook selection',async()=>{
 const db=createClient({url:'file::memory:'});await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');const notebook=new NotebookStore(db),store=new ReadingJournalStore(db);
 try{const row=await notebook.save('a',pick);const first=await store.observe('a',row.key,observation);assert.equal(first.events.length,1);assert.equal((await store.observe('a',row.key,{...observation,at:'2026-12-30T15:01:00Z'})).events.length,1);assert.equal((await store.get('b',row.key)).events.length,0);assert.deepEqual((await store.latestMany('a',[row.key])).get(row.key)?.event,observation);assert.equal((await store.latestMany('b',[row.key])).size,0);
 const changed=await store.conditions('a',row.key,{minMinutes:30,availability:true},first.revision,pick.game.startsAt,Date.parse(observation.at));assert.equal(changed.ruleHistory.length,1);await assert.rejects(()=>store.conditions('a',row.key,{minMinutes:20,availability:false},first.revision,pick.game.startsAt,Date.parse(observation.at)),{status:409});await assert.rejects(()=>store.conditions('a',row.key,{minMinutes:20,availability:false},changed.revision,pick.game.startsAt,Date.parse(pick.game.startsAt)),{status:409});
 await Promise.all([store.observe('a',row.key,{...observation,at:'2026-12-30T16:00:00Z',projectedMinutes:25}),store.observe('a',row.key,{...observation,at:'2026-12-30T16:01:00Z',projectedMinutes:27})]);const history=await store.get('a',row.key);assert.equal(history.rules.minMinutes,30);assert.ok(history.events.length>=2);
 await notebook.remove('a',row.key);await store.observe('a',row.key,{...observation,at:'2026-12-30T17:00:00Z',projection:2});assert.equal((await store.get('a',row.key)).events.length,0);
 }finally{db.close();}
});
test('published precision never mixes statistical units or includes late and unverified readings',()=>{
 const rows=[{market:'points' as const,pre:true,verified:true,difference:4},{market:'rebounds' as const,pre:true,verified:true,difference:-2},{market:'points' as const,pre:false,verified:true,difference:100},{market:'points' as const,pre:true,verified:false,difference:100}];const metrics=socialReadingMetrics(rows);assert.deepEqual(metrics.find(m=>m.market==='points'),{market:'points',n:1,mae:4});assert.deepEqual(metrics.find(m=>m.market==='rebounds'),{market:'rebounds',n:1,mae:2});assert.equal(metrics.find(m=>m.market==='assists')?.mae,null);
});
test('long replays preserve the first observation and the last sixty while remaining bounded',()=>{
 const events=Array.from({length:300},(_,i)=>({...observation,value:i})),compressed=compactReadingEvents(events);assert.ok(compressed.length<=120);assert.equal(compressed[0],events[0]);assert.deepEqual(compressed.slice(-60),events.slice(-60));
});
