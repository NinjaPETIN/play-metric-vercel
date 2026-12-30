import {test} from 'node:test';
import assert from 'node:assert/strict';
import {notebookAction} from '../lib/notebook-action';
import {currentNotebookEstimate,notebookSelectionKey,notebookUpdates,withNotebookReference,type NotebookPick} from '../lib/notebook';
import {evaluateNotebook} from '../lib/notebook-evaluation';
import type {Player} from '../lib/data';
import type {TeamGame} from '../lib/nba-snapshot';
import type {CalendarGame} from '../lib/calendar-live';
const base={id:'0022600001:2544:points',side:'over',line:29.5,projection:31.8,hits:2,n:3,recent:[{value:29,date:'2026-12-20',opponent:'BOS'},{value:30,date:'2026-12-21',opponent:'BOS'},{value:35,date:'2026-12-22',opponent:'BOS'}],game:{id:'0022600001',home:'LAL',away:'BOS',startsAt:'2026-12-30T00:00:00Z'},player:{id:'2544'}} as NotebookPick;
test('custom references recalculate history, keep the estimate and create stable independent snapshot identities',()=>{
 const copy=structuredClone(base),custom=withNotebookReference(base,30,'under');
 assert.equal(custom.hits,1);assert.equal(custom.projection,31.8);assert.equal(custom.reference,'custom');assert.equal(custom.referenceLine,29.5);assert.equal(notebookSelectionKey(custom),'0022600001:2544:points:under:30.0');assert.notEqual(notebookSelectionKey(base),notebookSelectionKey(custom));assert.deepEqual(base,copy);
 assert.equal(withNotebookReference(base,29.5,'over').reference,'statlane');
 for(const line of [NaN,Infinity,.2,0,200.5])assert.throws(()=>withNotebookReference(base,line,'over'));
});
test('save actions allow only explicit reference controls and reject modified projections or outcomes',()=>{
 assert.ok(notebookAction.safeParse({action:'save',id:base.id,line:30,side:'under'}).success);
 assert.ok(notebookAction.safeParse({action:'remove',id:notebookSelectionKey(base)}).success);
 assert.ok(notebookAction.safeParse({action:'remove',id:base.id}).success);
 for(const data of [{line:.3},{line:201},{side:'win'},{projection:999},{result:'won'},{player:'other'}])assert.equal(notebookAction.safeParse({action:'save',id:base.id,...data}).success,false);
});
test('saved change warnings compare against the immutable reading and never declare availability from a missing report',()=>{
 const fixture={...base.game,status:1,startsAt:'2026-12-30T01:00:00Z'} as CalendarGame,injury={playerId:'2544',name:'Player',team:'LAL',status:'En duda',reason:'Tobillo',reportedAt:'2026-12-29T19:00:00Z',returnDate:null,note:''};
 const changes=notebookUpdates(base,{...base,projection:32.5},fixture,[injury]);assert.equal(changes.length,3);assert.match(changes.join(' '),/horario/);assert.match(changes.join(' '),/proyección/);assert.match(changes.join(' '),/En duda/);
 assert.deepEqual(notebookUpdates(base,base,{...fixture,startsAt:base.game.startsAt},null),[]);
 assert.match(notebookUpdates({...base,availability:injury},base,{...fixture,startsAt:base.game.startsAt},[])[0],/confirmá/);
 assert.deepEqual(notebookUpdates(base,base,{...fixture,status:3},[injury]),[]);
});
const now=Date.parse('2026-12-31T15:00:00Z');
const finals:TeamGame[]=Array.from({length:24},(_,i)=>({id:'002260'+String(i+1).padStart(4,'0'),date:new Date(now-(24-i)*86400000).toISOString().slice(0,10),home:'LAL',away:'BOS',homeScore:100,awayScore:90}));
const player={id:'2544',name:'Player',team:'DEN',currentTeam:'DEN',lines:{points:999},games:finals.map(g=>({gameId:g.id,date:g.date,team:'LAL',opponent:'BOS',home:true,played:true,minutes:32,points:20,rebounds:8,assists:6,threes:2}))} as Player;
test('chronological evaluation uses earlier data, historical team identity and the same estimator with an honest L10 baseline',()=>{
 const result=evaluateNotebook([player],finals,'2026-12-31T10:00:00Z',now);
 assert.equal(result.days,12);assert.equal(result.players,1);assert.equal(result.metrics.points.n,12);assert.equal(result.metrics.points.mae,0);assert.equal(result.metrics.points.baselineMae,0);assert.equal(result.metrics.points.bias,0);
 const future={...player,games:[...player.games,{...player.games[0],date:'2030-01-01',points:9999}]};
 assert.deepEqual(evaluateNotebook([future],[...finals,{...finals[0],date:'2030-01-01'}],'2026-12-31T10:00:00Z',now),result);
 const legacy={...player,games:player.games.map(g=>({...g,team:undefined}))};assert.deepEqual(evaluateNotebook([legacy],finals,'2026-12-31T10:00:00Z',now),result);
});
test('held-out target values do not enter their own estimate or defense and missing histories do not fabricate metrics',()=>{
 const target=finals.at(-1)!,changed={...player,games:player.games.map(g=>g.gameId===target.id?{...g,points:100}:g)};
 const result=evaluateNotebook([changed],[target],'2026-12-31T10:00:00Z',now);assert.equal(result.metrics.points.n,1);assert.equal(result.metrics.points.mae,80);assert.equal(result.metrics.points.baselineMae,80);assert.equal(result.metrics.points.bias,-80);
 const empty=evaluateNotebook([],finals,'2026-12-31T10:00:00Z',now);assert.equal(empty.metrics.points.n,0);assert.equal(empty.metrics.points.mae,null);assert.equal(empty.from,null);
});
test('saved projections are refreshed even when they are no longer eligible for the recommendation list',()=>{
 const target={...base,market:'points',player:{id:player.id,name:player.name,team:'LAL'},game:{...base.game,date:'2026-12-31'}} as NotebookPick;
 const fixture={...target.game,status:1} as CalendarGame;
 const current=currentNotebookEstimate(target,player,fixture);assert.equal(current?.projection,20);
 assert.match(notebookUpdates(target,current??undefined,fixture,null).join(' '),/proyección/);
 assert.equal(currentNotebookEstimate(target,player,{...fixture,status:3}),null);
});
