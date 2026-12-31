import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readingObservation} from '../lib/reading-observation';
import type {Player} from '../lib/data';
import type {NotebookPick} from '../lib/notebook';
import type {Calendar} from '../lib/nba-snapshot';
import type {BoxFeed} from '../lib/live-boxscore';
const now=Date.parse('2026-12-30T19:00:00Z'),fixture={id:'0022600001',date:'2026-12-30',startsAt:'2026-12-30T20:00:00Z',home:'LAL',away:'BOS',homeId:1,awayId:2,homeName:'Lakers',awayName:'Celtics',status:1,statusText:'Por jugar',competition:'regular' as const,homeScore:null,awayScore:null},calendar={source:'nba_api',season:2026,fetchedAt:new Date(now).toISOString(),games:[fixture]} as Calendar;
const pick={id:fixture.id+':2544:points',player:{id:'2544',name:'LeBron James',team:'LAL'},game:fixture,market:'points',projection:31,minutes:32,availability:null} as unknown as NotebookPick;
const history=Array.from({length:10},(_,i)=>({gameId:String(226000020+i).padStart(10,'0'),date:new Date(now-(i+1)*86400000).toISOString().slice(0,10),team:'LAL',opponent:'BOS',home:true,played:true,minutes:32,points:30,rebounds:8,assists:7,threes:2})),player={id:'2544',name:'LeBron James',games:[...history].reverse()} as Player;
test('replay estimates sort prior history and exclude current, future and DNP games',()=>{
 const leaked={...player,games:[{...history[0],gameId:fixture.id,date:fixture.date,points:999},...player.games,{...history[0],played:false,minutes:0,points:999}]},source={players:[leaked],teamGames:[],fetchedAt:new Date(now).toISOString()},event=readingObservation(pick,source,calendar,null,true,null,now);assert.equal(event.phase,'scheduled');assert.equal(event.projection,30);assert.equal(event.projectedMinutes,32);assert.equal(event.value,null);assert.equal(event.availabilityKnown,false);assert.equal(pick.projection,31);
});
test('replay live readings require exact fixture and unique team/name identity, retain missing data and record DNP',()=>{
 const current={...calendar,games:[{...fixture,status:2}]},source={players:[player],teamGames:[],fetchedAt:new Date(now).toISOString()},person={id:'999',name:'LeBron James',didNotPlay:false,minutes:'18:30',points:24,rebounds:5,assists:3,threes:'2-6',fieldGoals:'8-15'},box={provider:'ESPN',status:'ready',fetchedAt:new Date(now).toISOString(),data:{game:{...fixture,id:'401900001',nbaId:fixture.id,state:'live'},teams:[{code:'LAL',players:[person]},{code:'BOS',players:[]}]}} as unknown as BoxFeed;
 const valid=readingObservation(pick,source,current,null,true,box,now);assert.equal(valid.value,24);assert.equal(valid.minutes,18.5);assert.equal(valid.attempts,15);assert.equal(valid.threeAttempts,6);
 const wrong=structuredClone(box);wrong.data!.game.nbaId='0022600002';assert.equal(readingObservation(pick,source,current,null,true,wrong,now).value,null);const duplicate=structuredClone(box);duplicate.data!.teams[0].players.push(duplicate.data!.teams[0].players[0]);assert.equal(readingObservation(pick,source,current,null,true,duplicate,now).value,null);
 assert.equal(readingObservation(pick,source,current,null,true,{...box,fetchedAt:new Date(now-91000).toISOString()},now).value,null);const dnp=structuredClone(box);dnp.data!.game.state='final';dnp.data!.teams[0].players[0].didNotPlay=true;const absent=readingObservation(pick,source,current,null,true,dnp,now);assert.equal(absent.participation,'dnp');assert.equal(absent.value,null);assert.equal(absent.minutes,null);
});
test('a final history score conflict cannot become a verified result',()=>{
 const current={...calendar,games:[{...fixture,status:3,homeScore:90,awayScore:100}]},record={...history[0],gameId:fixture.id,date:fixture.date,fieldGoalsAttempted:20,threeAttempts:6},source={players:[{...player,games:[record]}],fetchedAt:new Date(now).toISOString(),teamGames:[{id:fixture.id,date:fixture.date,home:'LAL',away:'BOS',homeScore:91,awayScore:100}]},event=readingObservation(pick,source,current,null,true,null,now);assert.equal(event.verified,false);assert.equal(event.value,null);assert.equal(event.attempts,null);
});
