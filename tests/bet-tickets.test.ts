import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {betAction,betProgress,betBoxProgress,betTicketStatus,betProgressLabel,type BetLeg,type BetTicket} from '../lib/bet-tickets';
import {BetTicketStore} from '../lib/bet-ticket-store';
import {parseBetTicket} from '../lib/bet-ticket-parser';
import type {BoxFeed} from '../lib/live-boxscore';
import {canonicalBetLegs} from '../lib/bet-ticket-feed';
const game={id:'0022600001',season:2026,date:'2026-12-30',startsAt:'2026-12-31T01:00:00.000Z',home:'DEN',away:'LAL',competition:'regular' as const},leg:BetLeg={gameId:game.id,playerId:'2544',playerName:'LeBron James',team:'LAL',market:'points',side:'over',line:24.5,game};
test('bet progression distinguishes required integers, live achievement and final settlement; missing values and DNP never become zero',()=>{
 let p=betProgress(leg,{state:'live',value:18,at:null});assert.equal(p.target,25);assert.equal(p.remaining,7);assert.equal(p.percent,72);assert.equal(p.state,'live');assert.equal(betProgressLabel(p,'over'),'Faltan 7');
 p=betProgress(leg,{state:'live',value:25,at:null});assert.equal(p.state,'reached');assert.equal(betTicketStatus([p]),'active');assert.equal(betProgress(leg,{state:'final',value:25,at:null}).state,'won');assert.equal(betProgress(leg,{state:'final',value:24,at:null}).state,'lost');
 assert.equal(betProgress({...leg,line:24},{state:'final',value:24,at:null}).state,'push');assert.equal(betProgress(leg,{state:'final',value:null,dnp:true,at:null}).state,'review');assert.equal(betProgress(leg,{state:'live',value:null,at:null}).percent,null);
 assert.equal(betProgress({...leg,line:10.5,side:'under'},{state:'live',value:7,at:null}).remaining,3);assert.equal(betProgress({...leg,line:10.5,side:'under'},{state:'live',value:11,at:null}).state,'exceeded');
 assert.equal(betProgress(leg,{state:'live',value:25,stale:true,at:null}).state,'live');assert.equal(betProgressLabel(betProgress(leg,{state:'live',value:25,stale:true,at:null}),'over'),'Sin actualizar');
 assert.equal(betProgress({...leg,manual:'void'},{state:'final',value:0,at:null}).state,'void');assert.equal(betProgress({...leg,manual:'won'},{state:'live',value:null,at:null}).manual,true);
});
test('live ticket values match exact fixture, team and unique normalized player name, never raw ESPN/NBA id equality',()=>{
 const now=Date.parse(game.startsAt!),person={id:'99999',name:'LeBron James',starter:true,onCourt:true,didNotPlay:false,minutes:'20',points:18,rebounds:7,assists:8,steals:1,blocks:0,turnovers:2,fouls:1,fieldGoals:'7-15',threes:'2-6',freeThrows:'2-2',plusMinus:0},feed={provider:'ESPN',status:'ready',fetchedAt:new Date(now).toISOString(),data:{game:{...game,nbaId:game.id,id:'401900001',homeName:'Denver',awayName:'Lakers',homeScore:80,awayScore:82,period:3,clock:'6:42',state:'live',detail:'C3 · 6:42'},teams:[{code:'LAL',name:'Lakers',score:82,players:[person]},{code:'DEN',name:'Denver',score:80,players:[]}]}} as BoxFeed;
 assert.equal(betBoxProgress(leg,feed,now)?.value,18);assert.deepEqual(betBoxProgress(leg,feed,now)?.context,{minutes:20,attempts:15,fouls:1});const absent=structuredClone(feed);absent.data!.teams[0].players[0].minutes=null;absent.data!.teams[0].players[0].fieldGoals=null;absent.data!.teams[0].players[0].fouls=null;assert.deepEqual(betBoxProgress(leg,absent,now)?.context,{minutes:null,attempts:null,fouls:null});assert.equal(betBoxProgress({...leg,market:'threeAttempts'},feed,now)?.value,6);assert.equal(betBoxProgress({...leg,market:'pra'},feed,now)?.value,33);
 assert.equal(betBoxProgress({...leg,game:{...game,startsAt:'2026-12-31T02:00:00.000Z'}},feed,now),null);assert.equal(betBoxProgress({...leg,team:'DEN'},feed,now),null);
 const duplicate=structuredClone(feed);duplicate.data!.teams[0].players.push(person);assert.equal(betBoxProgress(leg,duplicate,now),null);
 const stale=betBoxProgress(leg,{...feed,status:'stale'},now);assert.equal(stale?.stale,true);assert.equal(stale?.value,18);
});
test('ticket OCR drafts require unambiguous player names and identify unsupported partial markets without inventing selections',()=>{
 const players=[{id:'1',name:'Luka Dončić'},{id:'2',name:'Nikola Jokić'}];const hints=parseBetTicket('Luka Doncic\nMás de 24,5 puntos\n1.85\nNikola Jokic\nOver 10.5 rebounds\n1.90',players);assert.equal(hints.length,2);assert.equal(hints[0].line,24.5);assert.equal(hints[1].market,'rebounds');assert.equal(hints[1].line,10.5);
 assert.equal(parseBetTicket('Luka Doncic\nPrimer cuarto\nMás de 8.5 puntos',players)[0].unsupported,true);assert.equal(parseBetTicket('Luka Doncic\n25+ puntos',players)[0].line,24.5);assert.equal(parseBetTicket('Jugador desconocido\nOver 10.5 points',players).length,0);assert.equal(parseBetTicket('Luka Doncic\nOver 10.5 points',[...players,{id:'3',name:'Luka Doncic'}]).length,0);
});
test('ticket actions reject extra fields, injected snapshots, oversized combinations and impossible under-zero lines',()=>{
 const action={action:'save',id:'76ea7917-fae1-4e19-9730-211272431921',revision:0,title:'Mi ticket',legs:[{gameId:leg.gameId,playerId:leg.playerId,market:leg.market,side:leg.side,line:leg.line}]};assert.ok(betAction.safeParse(action).success);assert.ok(!betAction.safeParse({...action,user:'someone'}).success);assert.ok(!betAction.safeParse({...action,legs:[{...action.legs[0],value:50}]}).success);assert.ok(!betAction.safeParse({...action,legs:Array.from({length:13},()=>action.legs[0])}).success);assert.ok(!betAction.safeParse({...action,legs:[{...action.legs[0],side:'under',line:0}]}).success);
});
test('canonical ticket identities preserve the historical team after a transfer and reject unrelated players or repeated selections',()=>{
 const calendar:Parameters<typeof canonicalBetLegs>[1]={source:'nba_api',season:2026,fetchedAt:new Date().toISOString(),games:[{...game,homeId:1,awayId:2,homeName:'Denver',awayName:'Lakers',homeScore:100,awayScore:98,status:3,statusText:'Final'}]},data={players:[{id:leg.playerId,name:leg.playerName,team:'NYK',currentTeam:'NYK',games:[{gameId:game.id,date:game.date,opponent:'DEN',home:false,played:true,minutes:30}]}]} as Parameters<typeof canonicalBetLegs>[2],input={gameId:leg.gameId,playerId:leg.playerId,market:leg.market,side:leg.side,line:leg.line};
 assert.equal(canonicalBetLegs([input],calendar,data)[0].team,'LAL');assert.throws(()=>canonicalBetLegs([input,input],calendar,data));assert.throws(()=>canonicalBetLegs([{...input,playerId:'999'}],calendar,data));
});
test('private tickets are idempotent, bounded, isolated, versioned and cannot resurrect after deletion',async()=>{
 const db=createClient({url:'file::memory:'});await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');const store=new BetTicketStore(db),t:BetTicket={id:'76ea7917-fae1-4e19-9730-211272431921',revision:1,title:'Ticket',legs:[leg],savedAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
 try{await Promise.all(Array.from({length:4},()=>store.save('a',t,0)));assert.equal((await store.list('a')).length,1);assert.equal((await store.list('b')).length,0);await assert.rejects(()=>store.remove('b',t.id,1));const edited={...t,revision:2,title:'Editado'};const results=await Promise.allSettled([store.save('a',edited,1),store.save('a',{...edited,title:'Otra edición'},1)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);await assert.rejects(()=>store.save('a',edited,1));
 const saved=(await store.list('a'))[0],progress=[betProgress(leg,{state:'live',value:18,at:null})];await store.remember('a',saved,progress,new Date().toISOString());assert.deepEqual((await store.readings('a',[saved])).get(saved.id),progress);assert.equal((await store.readings('b',[saved])).size,0);await store.remove('a',saved.id,saved.revision);await store.remember('a',saved,progress,new Date().toISOString());assert.equal(await store.previous('a',saved),null);
 await Promise.all(Array.from({length:52},(_,i)=>store.save('c',{...t,id:String(i)},0).catch(e=>assert.equal(e.status,409))));assert.equal((await store.list('c')).length,50);
 }finally{db.close();}
});
