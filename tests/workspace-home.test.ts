import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homePicks,homeChanges,homeLeaders,homeResultGames,homeGames} from '../lib/workspace-home';
import type {CalendarGame} from '../lib/calendar-live';
import type {Player} from '../lib/data';
import type {CatalogStat} from '../lib/catalog-summary';
const stat=(average:number|null,n=10):CatalogStat=>({n,average,rate:null,hits:null,pushes:null,line:null,recent:[]});
function person(id:string,points:number|null,n=10,rebounds=0,assists=0){return {id,name:'Jugador '+id,team:'BOS',currentTeam:id==='1'?'LAL':'BOS',catalogStats:{points:stat(points,n),rebounds:stat(rebounds,n),assists:stat(assists,n)}} as Player;}
test('home prioritizes followed players and current teams, then fills six real entries without duplicates',()=>{
 const players=Array.from({length:9},(_,i)=>person(String(i+1),20+i));const before=players.map(p=>p.id);
 const rows=homePicks(players,{players:['nba:2','nba:1'],teams:['LAL']});
 assert.deepEqual(rows.map(r=>r.player.id),['2','1','9','8','7','6']);assert.equal(new Set(rows.map(r=>r.player.id)).size,6);assert.deepEqual(players.map(p=>p.id),before);
 assert.equal(homePicks([person('empty',null),person('short',30,0),person('zero',0)],{players:[],teams:[]}).length,1);
 assert.equal(homePicks(players.slice(0,2),{players:[],teams:[]}).length,2);
});
test('leaders rank each selected metric independently and exclude incomplete samples and invalid averages',()=>{
 const players=[person('1',30,10,2,9),person('2',25,10,12,4),person('3',100,4,50,50),person('4',10,5,0,0),person('5',NaN,10,NaN,NaN)];
 assert.deepEqual(homeLeaders(players,'points').map(r=>r.player.id),['1','2','4']);
 assert.deepEqual(homeLeaders(players,'rebounds').map(r=>r.player.id),['2','1','4']);
 assert.deepEqual(homeLeaders(players,'assists').map(r=>r.player.id),['1','2','4']);
 assert.equal(homeLeaders(players,'rebounds')[2].stat.average,0);
});
test('home changes compare observed windows and omit zero, unavailable and invalid minute changes',()=>{
 const sample=(id:string,delta:number,previousN=10)=>{const p=person(id,20);p.catalogStats!.points!.comparison={recentN:10,previousN,averageDelta:0,minutesDelta:delta,recentMinutes:30+delta,previousMinutes:30,from:null,through:null};return p;};
 const players=[sample('1',5),sample('2',-12),sample('3',10),sample('4',-7),sample('5',4),sample('6',0),sample('7',NaN),sample('8',20,0)];
 assert.deepEqual(homeChanges(players).map(r=>r.player.id),['2','3','4','1']);
 assert.equal(homeChanges(players)[0].comparison.recentMinutes,18);
});
test('personal selection filters strictly by following and ranks the chosen statistic',()=>{
 const players=[person('1',30,10,2),person('2',20,10,12),person('3',10,10,8)];
 assert.deepEqual(homePicks(players,{players:['nba:3'],teams:[]},6,'rebounds','following').map(r=>r.player.id),['3']);
 assert.equal(homePicks(players,{players:[],teams:[]},6,'points','following').length,0);
 assert.deepEqual(homePicks(players,{players:[],teams:[]},6,'rebounds').map(r=>r.player.id),['2','3','1']);
});
test('production changes use matching windows of the selected statistic',()=>{
 const p=person('1',20,10,12);p.catalogStats!.rebounds!.comparison={recentN:10,previousN:10,averageDelta:4,minutesDelta:0,recentMinutes:30,previousMinutes:30,from:null,through:null};
 const row=homeChanges([p],4,'production','rebounds')[0];assert.equal(row.before,8);assert.equal(row.after,12);assert.equal(row.delta,4);
 assert.equal(homeChanges([p]).length,0);assert.equal(homeChanges([p],4,'production','points').length,0);
});
test('result metadata requires exact chronological alignment and complete displayed coverage',()=>{
 const p=person('1',20);p.games=[{date:'2026-01-02',played:true,minutes:30,points:24},{date:'2026-01-01',played:true,minutes:28,points:20}] as Player['games'];
 assert.deepEqual(homeResultGames(p,'points',[20,24]).map(g=>g.date),['2026-01-01','2026-01-02']);
 assert.deepEqual(homeResultGames(p,'points',[24,20]),[]);assert.deepEqual(homeResultGames(p,'points',[20]),[]);
});
test('schedule keeps live games first and prioritizes followed teams within the same state',()=>{
 const games=[{id:'1',status:1,home:'BOS',away:'NYK'},{id:'2',status:1,home:'LAL',away:'MIA'},{id:'3',status:2,home:'DEN',away:'UTA'},{id:'4',status:3,home:'LAL',away:'CHI'}].map(g=>({...g,date:'2026-01-01',startsAt:'2026-01-01T22:00:00Z'})) as CalendarGame[];
 assert.deepEqual(homeGames(games,Date.parse('2026-01-01T23:00:00Z'),['LAL']).map(g=>g.id),['3','2','1','4']);
});
