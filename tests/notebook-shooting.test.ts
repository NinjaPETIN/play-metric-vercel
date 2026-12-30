import {test} from 'node:test';
import assert from 'node:assert/strict';
import {notebookAttempt,notebookShooting} from '../lib/notebook-shooting';
import {buildNotebook,withNotebookReference} from '../lib/notebook';
import type {Player} from '../lib/data';
import type {CalendarGame} from '../lib/calendar-live';
test('shooting averages use only observed attempts, include real zeroes and expose coverage separately',()=>{
 assert.deepEqual(notebookShooting([{fieldGoalsAttempted:20,threeAttempts:10},{fieldGoalsAttempted:10,threeAttempts:0},{fieldGoalsAttempted:0},{}]),{fieldGoals:{average:10,n:3,total:4},threes:{average:5,n:2,total:4}});
 for(const value of [undefined,null,NaN,Infinity,-1,1.5,'0'])assert.equal(notebookAttempt(value),null);
 assert.equal(notebookAttempt(0),0);
 assert.deepEqual(notebookShooting([{},{}]).threes,{average:null,n:0,total:2});
});
test('notebook attempts belong to the exact chart sample and survive custom reference changes without projection changes',()=>{
 const now=Date.parse('2026-12-30T15:00:00Z'),fixture={id:'0022600999',date:'2026-12-30',home:'LAL',away:'BOS',status:1,competition:'regular',startsAt:new Date(now+3600000).toISOString()} as CalendarGame;
 const games=Array.from({length:15},(_,i)=>({gameId:String(226000020+i).padStart(10,'0'),date:new Date(now-(i+1)*86400000).toISOString().slice(0,10),team:'LAL',opponent:'BOS',home:true,played:true,minutes:32,points:30,rebounds:8,assists:7,threes:2,fieldGoalsAttempted:i<10?20:100,threeAttempts:i<10?5:99}));
 const player={id:'2544',name:'Player',team:'LAL',currentTeam:'LAL',lines:{points:25.5},games} as Player;
 const pick=buildNotebook({players:[player],games:[fixture],now,sourceAt:new Date(now).toISOString(),season:2026})[0];
 assert.ok(pick);assert.equal(pick.recent.length,10);assert.ok(pick.recent.every(g=>g.fieldGoalsAttempted===20&&g.threeAttempts===5));
 const custom=withNotebookReference(pick,28.5,'under');assert.deepEqual(custom.recent,pick.recent);assert.equal(custom.projection,pick.projection);assert.equal(notebookShooting(custom.recent).threes.average,5);
});
