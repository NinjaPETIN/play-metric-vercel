import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homePicks,homePins,homeNextGame,homeChartScale} from '../lib/workspace-home';
import {summarizeCatalogPlayer} from '../lib/catalog-summary';
import {createHomeVisit,homeVisitChanges,parseHomeVisit} from '../lib/home-visit';
import type {Player} from '../lib/data';
import type {CalendarGame} from '../lib/calendar-live';
import type {PlayerInjury} from '../lib/player-injuries';
import type {DeskSummary} from '../lib/research-store';
const player=(id:string,average=20)=>({id,name:'Jugador '+id,team:'BOS',currentTeam:'BOS',catalogStats:{points:{n:10,average,line:20,rate:.5,hits:5,pushes:0,lastGameDate:'2026-12-27'}}}) as Player;
test('pins preserve personal order without bypassing following or inventing unavailable data',()=>{
 const players=[player('1',30),player('2',40),player('3',20),player('4',10)];assert.deepEqual(homePins('3,3,wrong,2,4,1'),['3','2','4']);
 assert.deepEqual(homePicks(players,{players:[],teams:[]},6,'points','explore',['4','3']).map(p=>p.player.id),['4','3','2','1']);
 assert.deepEqual(homePicks(players,{players:['nba:1'],teams:[]},6,'points','following',['4']).map(p=>p.player.id),['1']);assert.equal(homePicks(players,{players:[],teams:[]},6,'rebounds','explore',['4']).length,0);
});
test('upcoming context requires verified live state or a confirmed future start for the current team',()=>{
 const now=Date.parse('2026-12-28T22:00:00Z'),game=(id:string,status:number,startsAt:string,more={})=>({id,status,startsAt,home:'BOS',away:'NYK',...more}) as CalendarGame;
 const scheduled=game('future',1,'2026-12-29T22:00:00Z'),live=game('live',2,'2026-12-28T21:00:00Z',{live:{stale:false}}),past=game('past',1,'2026-12-27T22:00:00Z'),unknown=game('unknown',1,''),final=game('final',3,'2026-12-28T21:00:00Z');
 assert.equal(homeNextGame([scheduled,past,unknown,final],'BOS',now)?.id,'future');assert.equal(homeNextGame([scheduled,live],'BOS',now)?.id,'live');assert.equal(homeNextGame([scheduled],'LAL',now),null);assert.equal(homeNextGame([past,unknown,final],'BOS',now),null);assert.equal(homeNextGame([scheduled],'BOS',0),null);
});
test('chart scale includes references above every result and periods reflect the actual sample',()=>{
 assert.equal(homeChartScale([1,2,null],31.5),31.5);assert.equal(homeChartScale([40,2],20),40);assert.equal(homeChartScale([],null),1);
 const p=player('1');p.games=[{date:'2026-12-28',played:true,minutes:30,points:20},{date:'2026-12-27',played:false,minutes:0,points:0},{date:'2026-12-26',played:true,minutes:20,points:10}] as Player['games'];const stat=summarizeCatalogPlayer(p).points!;assert.equal(stat.n,2);assert.deepEqual(stat.period,{from:'2026-12-26',through:'2026-12-28'});assert.deepEqual(stat.recent,[10,20]);
});
test('visit changes require an observed baseline and never infer recovery from a missing injury report',()=>{
 const now=Date.parse('2026-12-28T22:00:00Z'),p=player('1'),previous=createHomeVisit([p],[],['1'],[{playerId:'1',status:'Fuera',reportedAt:'2026-12-28T20:00:00Z',team:'BOS'}] as PlayerInjury[],2026,now-3600000),same=createHomeVisit([p],[],['1'],[],2026,now);
 assert.deepEqual(homeVisitChanges(previous,same,[p],[]),[]);assert.deepEqual(homeVisitChanges(null,same,[p],[]),[]);
 p.catalogStats!.points!.lastGameDate='2026-12-28';const changed=createHomeVisit([p],[],['1'],[{playerId:'1',status:'Probable',reportedAt:'2026-12-28T21:30:00Z',team:'BOS'}] as PlayerInjury[],2026,now),events=homeVisitChanges(previous,changed,[p],[]);assert.deepEqual(events.map(e=>e.id),['game:1','status:1']);assert.equal(events[1].detail,'Fuera → Probable');
 assert.deepEqual(homeVisitChanges({...previous,season:2025},changed,[p],[]),[]);assert.equal(parseHomeVisit(JSON.stringify(previous),now)?.season,2026);assert.equal(parseHomeVisit(JSON.stringify({...previous,at:now+120000}),now),null);assert.equal(parseHomeVisit('{broken',now),null);
});
test('saved-analysis changes compare the actual selection and retain authorized board links',()=>{
 const now=Date.parse('2026-12-28T22:00:00Z'),p=player('1'),row={id:'b2b12840-b763-4af7-b2b3-1dc5ea043916',selection:{players:['1'],market:'points',last:10,venue:'all',opponent:'all',minutes:0,line:null,season:2026},createdAt:'2026-12-27T20:00:00Z',members:1} as DeskSummary,previous=createHomeVisit([p],[row],['1'],[],2026,now-3600000),next={...row,selection:{...row.selection,last:5}},current=createHomeVisit([p],[next],['1'],[],2026,now),events=homeVisitChanges(previous,current,[p],[next]);
 assert.equal(events.length,1);assert.equal(events[0].detail,'Selección guardada actualizada');assert.ok(events[0].href.includes('last=5'));assert.ok(events[0].href.endsWith('&board='+row.id));
});
