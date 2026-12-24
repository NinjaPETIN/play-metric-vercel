import test from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {mkdtemp,rm} from 'node:fs/promises';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {parseResearchSelection,researchPath,researchSample,researchSummary,researchAxis,blindCases,blindPrior,blindOutcome,defaultResearchSelection} from '../lib/editorial-research';
import {ResearchStore,researchVersion} from '../lib/research-store';
import {PlanError} from '../lib/account-plan';
import {publicDataUrl,safePublicPayload} from '../lib/client-data-cache';
import type {Player} from '../lib/data';
import type {TeamGame} from '../lib/nba-snapshot';

const games=Array.from({length:25},(_,i)=>({gameId:'002260'+String(1000+i),date:'2025-11-'+String(i+1).padStart(2,'0'),team:'LAL',opponent:i%2?'BOS':'NYK',home:i%2===0,played:true,minutes:20+i%12,points:10+i,rebounds:5,assists:4,threes:2}));
const player:Player={id:'2544',name:'LeBron James',team:'LAL',currentTeam:'LAL',position:'SF',color:'#ccc',base:[0,0,0,0],lines:{points:24.5} as Player['lines'],games};
const results:TeamGame[]=games.map(g=>({id:g.gameId,date:g.date,home:g.home?'LAL':g.opponent,away:g.home?g.opponent:'LAL',homeScore:115,awayScore:110}));

test('editorial links retain explicit zero/full-season samples and reject invalid values without injecting destinations',()=>{
 const chosen=parseResearchSelection(new URLSearchParams('players=2544,2544,bad,201939&stat=points&last=0&venue=away&opponent=BOS&minutes=23&line=0&season=2025'));
 assert.deepEqual(chosen.players,['2544','201939']);assert.equal(chosen.last,0);assert.equal(chosen.line,0);assert.equal(chosen.venue,'away');
 assert.deepEqual(parseResearchSelection(new URL(researchPath(chosen),'https://local.invalid').searchParams),chosen);
 const invalid=parseResearchSelection(new URLSearchParams('players=//evil,<script>,2&stat=unknown&last=999&line=Infinity&minutes=-4&opponent=https://evil'));
 assert.deepEqual(invalid.players,['2']);assert.equal(invalid.market,'points');assert.equal(invalid.last,10);assert.equal(invalid.line,null);assert.equal(invalid.minutes,0);assert.equal(invalid.opponent,'all');
});
test('Mesa applies venue/rival/minutes before the selected window, keeps ties separate, and shares the exact sample',()=>{
 const selected={...defaultResearchSelection,players:['2544'],last:5,venue:'away' as const,opponent:'BOS',minutes:22,line:29};
 const expected=games.filter(g=>!g.home&&g.opponent==='BOS'&&g.minutes>=22).toReversed().slice(0,5),actual=researchSummary(player,selected);
 assert.deepEqual(actual.games,expected);assert.equal(actual.n,5);assert.equal(actual.hits,expected.filter(g=>g.points>29).length);assert.equal(actual.pushes,expected.filter(g=>g.points===29).length);
 assert.equal(actual.average,expected.reduce((a,g)=>a+g.points,0)/5);assert.equal(actual.minutes,expected.reduce((a,g)=>a+g.minutes,0)/5);
 assert.deepEqual(researchSample(player,{...selected,last:0}),games.filter(g=>!g.home&&g.opponent==='BOS'&&g.minutes>=22).toReversed());
 assert.equal(researchSample(player,{...selected,opponent:'ZZZ'}).length,0);
});
test('chart axes preserve a zero baseline and exact integer ticks for small stats, large totals and custom references',()=>{
 for(const [values,line,expected] of [[[0,null],null,4],[[3,5],null,8],[[12,15],null,20],[[27,37],29.5,40],[[30,35],42.5,80],[[121],null,200]] as [(number|null)[],number|null,number][]){const max=researchAxis(values,line);assert.equal(max,expected);assert.equal(max/4,Math.trunc(max/4));assert.ok(max>=Math.max(line??0,...values.map(n=>n??0)));}
});
test('blind cases require a final reconciled result, sufficient strictly earlier games and no current/future day',()=>{
 const cases=blindCases(player,results);assert.equal(cases.length,12);assert.equal(cases[0].id,games[24].gameId);assert.equal(Object.hasOwn(cases[0],'points'),false);assert.equal(Object.hasOwn(cases[0],'homeScore'),false);
 assert.equal(blindCases(player,[]).length,0);assert.equal(blindCases({...player,games:games.slice(0,5)},results).length,0);
 const wrong=results.map(r=>({...r,home:'ATL',away:'DEN'}));assert.equal(blindCases(player,wrong).length,0);
 const future={...games[24],gameId:'0022699999',date:'2099-01-01'};assert.equal(blindCases({...player,games:[...games,future]},[...results,{...results[0],id:future.gameId,date:future.date}]).some(c=>c.id===future.gameId),false);
});
test('a blind sample excludes target, later results, same-day games and nonparticipation, regardless of source order',()=>{
 const contaminated={...player,games:[{...games[0],date:'2025-11-20',gameId:'0022698888',points:999},{...games[0],date:'2025-11-19',played:false,points:998},...games.toReversed(),{...games[0],date:'2025-11-18',minutes:0,points:997}]};
 const prior=blindPrior(contaminated,'2025-11-20');assert.equal(prior.length,10);assert.ok(prior.every(g=>g.date<'2025-11-20'&&g.played&&g.minutes>0));assert.equal(prior[0].date,'2025-11-19');assert.ok(!JSON.stringify(prior).includes('999'));
 const changed=prior.map((g,i)=>i?g:{...g,points:g.points+1});assert.notEqual(researchVersion(prior),researchVersion(changed));
});
test('only the explicit public Radar endpoint is browser-cacheable; private boards and historical readings never are',()=>{
 assert.equal(publicDataUrl('/api/research/radar?last=5'),true);assert.equal(publicDataUrl('/api/research/mesa?id=test'),false);assert.equal(publicDataUrl('/api/research/blind?player=2544'),false);
 assert.equal(safePublicPayload('/api/research/radar',{players:[{id:'2544',games:[],catalogStats:{}}]}),true);
 assert.equal(safePublicPayload('/api/research/radar',{players:[player]}),false);
 assert.equal(safePublicPayload('/api/research/radar',{players:[],account:{id:'secret'}}),false);
});
test('shared desks enforce membership, immutable authors, owner revisions, concurrent notes and isolated first blind readings',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'statlane-research-')),db=createClient({url:'file:'+join(directory,'test.db')});
 try{
  await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');const store=new ResearchStore(db),selection={...defaultResearchSelection,players:['2544'],season:2025};
  const created=await store.create('owner','Dueño',selection),guest=await store.get(created.id,'reader');assert.equal(guest.isOwner,false);assert.equal(guest.joined,false);assert.ok(!JSON.stringify(guest).includes('owner'));
  await assert.rejects(store.change(created.id,'reader',{kind:'note',note:{player:'2544',game:games[0].gameId,date:games[0].date,body:'No soy miembro'}}),e=>e instanceof PlanError&&e.status===403);
  const joined=await store.change(created.id,'reader',{kind:'join',name:'Lector'});assert.equal(joined.joined,true);assert.deepEqual(joined.members,['Dueño','Lector']);
  assert.equal((await store.list('owner'))[0].id,created.id);assert.equal((await store.list('reader'))[0].id,created.id);assert.deepEqual(await store.list('other-account'),[]);
  await assert.rejects(store.change(created.id,'reader',{kind:'selection',selection,revision:joined.revision}),e=>e instanceof PlanError&&e.status===403);
  await assert.rejects(store.change(created.id,'owner',{kind:'selection',selection,revision:1}),e=>e instanceof PlanError&&e.status===409);
  await assert.rejects(store.change(created.id,'reader',{kind:'note',note:{player:'999',game:games[0].gameId,date:games[0].date,body:'Otro jugador'}}),e=>e instanceof PlanError&&e.status===400);
  await Promise.all([1,2,3].map(i=>store.change(created.id,'reader',{kind:'note',note:{player:'2544',game:games[0].gameId,date:games[0].date,body:'Nota '+i}})));
  const updated=await store.get(created.id,'owner');assert.equal(updated.notes.length,3);assert.equal(new Set(updated.notes.map(n=>n.id)).size,3);assert.ok(updated.notes.every(n=>n.author==='Lector'));
  const revised=await store.change(created.id,'owner',{kind:'selection',selection:{...selection,last:20},revision:updated.revision});assert.equal(revised.selection.last,20);assert.equal(revised.notes.length,3);
  const reading={note:'Mi primera lectura',question:'Volumen de tiro',version:researchVersion(games),sample:blindPrior(player,games[24].date),at:new Date().toISOString(),outcome:blindOutcome(games[24],results[24])};
  assert.equal(await store.reading('owner','2544',games[24].gameId),null);await store.reveal('owner','2544',games[24].gameId,reading);const attempt=await store.reveal('owner','2544',games[24].gameId,{...reading,note:'Una edición después de ver el resultado',sample:[]});assert.equal(attempt.note,'Mi primera lectura');assert.deepEqual(attempt.sample,reading.sample);assert.equal(await store.reading('reader','2544',games[24].gameId),null);
  const simultaneous=await Promise.all(['A','B'].map(note=>store.reveal('reader','2544',games[24].gameId,{...reading,note})));assert.equal(simultaneous[0].note,simultaneous[1].note);
 }finally{db.close();const target=resolve(directory);assert.equal(dirname(target),resolve(tmpdir()));assert.ok(basename(target).startsWith('statlane-research-'));await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:50});}
});

test('restored Mesa keeps all markets, L30, under direction, exact dates and exclusions without backfilling the window',()=>{
 const query=new URLSearchParams('players=2544&stat=steals&last=30&side=under&competition=playoffs&from=2025-11-03&to=2025-11-23&excluded='+games[22].gameId+'&sample='+games.slice(2,23).map(g=>g.gameId).join(',')),chosen=parseResearchSelection(query);
 assert.equal(chosen.market,'steals');assert.equal(chosen.last,30);assert.equal(chosen.side,'under');assert.equal(chosen.competition,'playoffs');assert.deepEqual(parseResearchSelection(new URL(researchPath(chosen),'https://local.invalid').searchParams),chosen);
 const selected={...defaultResearchSelection,players:['2544'],last:5,line:30,side:'under' as const,excluded:[games[24].gameId]};const actual=researchSummary(player,selected);assert.equal(actual.games.length,4);assert.equal(actual.games[0].gameId,games[23].gameId);assert.equal(actual.hits,actual.games.filter(g=>g.points<30).length);
 const dated=researchSummary(player,{...chosen,market:'points',line:30});assert.ok(dated.games.every(g=>g.date>='2025-11-03'&&g.date<='2025-11-23'&&g.gameId!==games[22].gameId));assert.equal(dated.games.length,20);
});
