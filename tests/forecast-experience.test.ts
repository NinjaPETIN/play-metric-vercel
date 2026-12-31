import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forecastComparison,forecastChanges,forecastReadingSignature} from '../lib/forecast-experience';
import {chartKeyIndex} from '../lib/chart-navigation';
import {buildForecast,forecastOutcome} from '../lib/match-forecast';
import {forecastFixture} from './fixtures/match-forecast';

test('comparison reports signed real minus forecast and never substitutes missing or DNP results with zero',()=>{
 assert.equal(forecastComparison(10,13.2).difference,3.2);
 assert.equal(forecastComparison(10,8).difference,-2);
 assert.equal(forecastComparison(0,0).difference,0);
 assert.equal(forecastComparison(10,null).state,'pending');
 assert.equal(forecastComparison(null,12).state,'unestimated');
 assert.deepEqual(forecastComparison(10,0,true),{projected:10,actual:null,difference:null,state:'void'});
});
test('recorded readings surface fresh availability and schedule changes without rewriting projections',()=>{
 const s=forecastFixture(),f={...buildForecast(s.calendar,s.match,s.players,s.calendar.fetchedAt,[],s.now),capturedAt:new Date(s.now).toISOString()},original=JSON.stringify(f),p=f.players[0];
 const injury={playerId:p.id,name:p.name,team:p.team,status:'Fuera' as const,reason:'Tobillo',reportedAt:new Date(s.now).toISOString(),returnDate:null,note:''};
 assert.ok(forecastChanges(f,s.match,[],[injury],injury.reportedAt,s.now).some(c=>c.id==='injury:'+p.id&&c.urgent));
 assert.ok(!forecastChanges(f,s.match,[],[injury],new Date(s.now-7200000).toISOString(),s.now).some(c=>c.kind==='availability'));
 assert.ok(!forecastChanges(f,{...s.match,status:2},[],[injury],injury.reportedAt,s.now).some(c=>c.kind==='availability'));
 assert.ok(forecastChanges(f,{...s.match,startsAt:'2027-01-02T23:00:00Z'},[],[],injury.reportedAt,s.now,f).some(c=>c.kind==='schedule'));
 assert.equal(JSON.stringify(f),original);
});
test('reading signatures ignore fetch timestamps but detect confirmed results',()=>{
 const s=forecastFixture(),forecast=buildForecast(s.calendar,s.match,s.players,s.calendar.fetchedAt,[],s.now),data={forecast,outcome:forecastOutcome(forecast,s.match,s.players),quality:'ready' as const,recording:'recorded' as const,history:{recorded:0,settled:0,mae:null,rows:[]}};
 assert.equal(forecastReadingSignature(data),forecastReadingSignature({...data,forecast:{...forecast,generatedAt:'2027-01-01T00:00:00Z',sourceAt:'2027-01-01T00:00:00Z'}}));
 assert.notEqual(forecastReadingSignature(data),forecastReadingSignature({...data,outcome:forecastOutcome(forecast,{...s.match,status:3,awayScore:104,homeScore:110},s.players)}));
});
test('minute-change alerts require eight verified earlier fixtures from the same competition',()=>{
 const s=forecastFixture(),f={...buildForecast(s.calendar,s.match,s.players,s.calendar.fetchedAt,[],s.now),capturedAt:new Date(s.now).toISOString()},p=f.players[0],players=structuredClone(s.players),player=players.find(r=>r.id===p.id)!;
 for(const g of player.games)g.minutes=38;
 const changes=forecastChanges(f,s.match,players,[],s.calendar.fetchedAt,s.now,null,s.calendar.games);
 assert.ok(changes.some(c=>c.id==='minutes:'+p.id));
 assert.ok(!forecastChanges(f,s.match,players,[],s.calendar.fetchedAt,s.now,null,s.calendar.games.map(g=>({...g,competition:'preseason'}))).some(c=>c.kind==='minutes'));
 player.games=player.games.slice(-7);assert.ok(!forecastChanges(f,s.match,players,[],s.calendar.fetchedAt,s.now,null,s.calendar.games).some(c=>c.id==='minutes:'+p.id));
});
test('chart keyboard navigation stays inside its sample and supports endpoints',()=>{
 assert.equal(chartKeyIndex('ArrowLeft',0,10),0);assert.equal(chartKeyIndex('ArrowRight',9,10),9);
 assert.equal(chartKeyIndex('Home',5,10),0);assert.equal(chartKeyIndex('End',5,10),9);
 assert.equal(chartKeyIndex('Escape',5,10),null);assert.equal(chartKeyIndex('End',0,0),null);
});
