import test from 'node:test';
import assert from 'node:assert/strict';
import {homeSourcePlayers,readHomeLayout,readSignalQuality,signalQuality} from '../lib/home-experience';
import type {Player} from '../lib/data';
import type {CalendarGame} from '../lib/calendar-live';
const players=[{id:'1',team:'BOS',currentTeam:'LAL'},{id:'2',team:'BOS'},{id:'3',team:'OKC'},{id:'4',team:'LAL',currentTeam:null}] as Player[];
const games=[{date:'2026-12-28',startsAt:'2026-12-29T01:00:00Z',home:'LAL',away:'BOS',status:1},{date:'2026-12-29',startsAt:'2026-12-30T01:00:00Z',home:'OKC',away:'SAS',status:1}] as CalendarGame[];
test('Today uses Argentina boundaries, current teams and the actual date without falling back to a previous slate',()=>{
 const now=Date.parse('2026-12-29T00:30:00Z'),watch={players:[],teams:[]};
 assert.deepEqual(homeSourcePlayers(players,'today',games,now,watch).map(p=>p.id),['1','2']);
 assert.deepEqual(homeSourcePlayers(players,'today',games,Date.parse('2026-12-31T12:00:00Z'),watch),[]);
 assert.deepEqual(homeSourcePlayers(players,'today',games,0,watch),[]);
 assert.equal(homeSourcePlayers(players,'explore',games,now,watch),players);
});
test('Following includes watched identities and current teams without retaining a former team',()=>{
 assert.deepEqual(homeSourcePlayers(players,'following',games,1,{players:['nba:3'],teams:['BOS']}).map(p=>p.id),['2','3']);
});
test('Block preferences and signal controls reject corrupt and unknown settings',()=>{
 assert.deepEqual(readHomeLayout('{"players":"hidden","news":"compact","signals":"less","admin":"hidden","saved":"injected"}'),{players:'hidden',news:'compact',signals:'less'});
 for(const raw of ['[]','null','bad'])assert.deepEqual(readHomeLayout(raw),{});
 assert.deepEqual(readSignalQuality('{"minutes":25,"games":10}'),{minutes:25,games:10});
 assert.deepEqual(readSignalQuality('{"minutes":-1,"games":1000}'),{minutes:0,games:5});
});
test('Signal qualification uses the declared L10 mean and the actual selected sample count',()=>{
 const p={catalogStats:{points:{n:10,minutesAverage:20}}} as Player;
 assert.equal(signalQuality(p,'points',{minutes:15,games:5},5),true);
 assert.equal(signalQuality(p,'points',{minutes:25,games:5},5),false);
 assert.equal(signalQuality(p,'points',{minutes:0,games:10},5),false);
 assert.equal(signalQuality({catalogStats:{points:{n:10}}} as Player,'points',{minutes:15,games:5}),false);
});
