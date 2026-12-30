import {test} from 'node:test';
import assert from 'node:assert/strict';
import {primaryWorkspaces,workspaceSection} from '../lib/workspace-navigation';
import {homeGameDay,homeGames} from '../lib/workspace-home';
import type {CalendarGame} from '../lib/calendar-live';

test('primary navigation exposes La libreta while keeping analysis and reviews inside their parent workspace',()=>{
 assert.deepEqual(primaryWorkspaces.map(item=>item.label),['Inicio','Jugadores','Partidos','La libreta','Seguimiento','Comunidad']);
 for(const path of ['/mesa?players=2544','/comparador?players=2544,201939','/jugadores/lebron-james','/equipos/LAL'])assert.equal(workspaceSection(path),'/explorar');
 for(const path of ['/seguimiento?tab=analisis','/seguimiento/revisar?player=2544','/a-ciegas'])assert.equal(workspaceSection(path),'/seguimiento');
 assert.equal(workspaceSection('/partidos/0022600001'),'/jornada');
 for(const path of ['/libreta','/libreta?player=2544&market=points'])assert.equal(workspaceSection(path),'/libreta');
 assert.equal(workspaceSection('/radar'),'/inicio');
});
const match=(id:string,startsAt:string,status:1|2|3):CalendarGame=>({id,date:startsAt.slice(0,10),startsAt,status,statusText:'',home:'BOS',away:'NYK',homeId:1,awayId:2,homeName:'Boston Celtics',awayName:'New York Knicks',homeScore:status===1?null:100,awayScore:status===1?null:95,competition:'regular'});
test('home uses Argentina days and prioritizes current games without pulling in another day',()=>{
 const now=Date.parse('2026-12-27T02:30:00Z'),late=match('2','2026-12-27T02:00:00Z',2),scheduled=match('3','2026-12-27T02:45:00Z',1),tomorrow=match('4','2026-12-27T22:00:00Z',1),finished=match('1','2026-12-26T23:00:00Z',3);
 assert.equal(homeGameDay(late),'2026-12-26');
 assert.deepEqual(homeGames([tomorrow,finished,scheduled,late],now).map(g=>g.id),['2','3','1']);
 assert.equal(homeGames([late],0).length,0);
});
test('home falls back to a complete recent day rather than mixing old and future games',()=>{
 const now=Date.parse('2026-12-27T19:00:00Z'),old=match('1','2026-12-24T23:00:00Z',3),recent=match('2','2026-12-26T23:00:00Z',3),future=match('3','2026-12-29T23:00:00Z',1);
 assert.deepEqual(homeGames([future,old,recent],now).map(g=>g.id),['2']);
 assert.deepEqual(homeGames([future],now).map(g=>g.id),['3']);
});

test('the home game day includes every matchup without mixing Argentina dates',()=>{
 const now=Date.parse('2026-12-30T18:00:00Z'),day=Array.from({length:15},(_,i)=>match(String(i+1),'2026-12-30T23:00:00Z',i===0?2:i===14?3:1));
 const result=homeGames([...day,match('next','2026-12-31T23:00:00Z',1)],now);
 assert.equal(result.length,15);assert.equal(new Set(result.map(g=>g.id)).size,15);assert.equal(result[0].status,2);assert.equal(result.at(-1)!.status,3);assert.ok(result.every(g=>homeGameDay(g)==='2026-12-30'));
});
