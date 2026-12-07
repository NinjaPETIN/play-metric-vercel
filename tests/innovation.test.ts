import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePlayerInjuries,returnEstimate} from '../lib/player-injuries';
import {playContextPath,canonicalPlayContext} from '../lib/play-context';
import {readMarkup,compactPoints} from '../lib/visual-markup';
import {momentSummary} from '../lib/moment-comparison';
import type {CourtPlay} from '../lib/court-playback';
test('injury reports preserve published reasons and estimates without deriving injury onset or matching unknown names',()=>{
 const now=Date.parse('2026-12-06T15:00:00Z'),row={athlete:{displayName:'LeBron James',team:{abbreviation:'LAL'}},status:'Out',date:'2026-12-05T12:00Z',details:{type:'Ankle',side:'Left',returnDate:'2026-12-10'}};
 const reports=normalizePlayerInjuries({injuries:[{injuries:[row,{...row,athlete:{displayName:'Unknown QA player'}},{...row,date:'2026-12-07T12:00Z'}]}]},now);
 assert.equal(reports.length,1);assert.equal(reports[0].playerId,'2544');assert.equal(reports[0].reason,'Tobillo · izquierdo');assert.equal(reports[0].returnDate,'2026-12-10');assert.match(returnEstimate(reports[0].returnDate,now),/en 4 días.*estimado/);assert.match(returnEstimate(null,now),/no publicado/);assert.match(returnEstimate('2026-12-01',now),/sin confirmar/);
});
test('play conversation links preserve an exact event and reject external, traversal and malformed contexts',()=>{
 const link=playContextPath('espn-401909452','401909452101');assert.equal(canonicalPlayContext(link),link);
 for(const bad of ['https://evil.test/partidos/espn-4?courtPlay=a','/partidos/../4?courtPlay=a','/partidos/espn-4?courtPlay=a&courtPlay=b','/partidos/espn-4?courtPlay=<script>','/partidos/espn-4?courtPlay=a&token=secret'])assert.equal(canonicalPlayContext(bad),null);
});
test('moment comparisons use event identity across equal clocks, inclusive boundaries and only known score deltas',()=>{
 const plays:CourtPlay[]=[{id:'a',text:'start',period:1,clock:'5:00',awayScore:0,homeScore:0,team:null},{id:'b',text:'shot',period:1,clock:'5:00',awayScore:3,homeScore:0,team:'BOS',shot:{value:3,made:true}},{id:'c',text:'miss',period:1,clock:'5:00',awayScore:3,homeScore:0,team:'DET',shot:{value:2,made:false}}];
 assert.deepEqual(momentSummary(plays,'b','c')&&[momentSummary(plays,'b','c')!.away,momentSummary(plays,'b','c')!.made,momentSummary(plays,'b','c')!.attempts],[3,1,2]);assert.equal(momentSummary(plays,'a','c')!.away,null);assert.equal(momentSummary(plays,'c','b'),null);assert.equal(momentSummary(plays,'missing','c'),null);
});
test('visual annotations validate bounded geometry and preserve stroke endpoints during compression',()=>{
 const points=Array.from({length:100},(_,i)=>[i,i] as [number,number]),reduced=compactPoints(points);assert.equal(reduced.length,20);assert.deepEqual(reduced[0],points[0]);assert.deepEqual(reduced.at(-1),points.at(-1));
 const valid={note:'Un resultado excepcional',paths:[{points:[[10,20],[50,40]],color:'violet',arrow:true}]};assert.deepEqual(readMarkup(JSON.stringify(valid)),valid);
 for(const invalid of [{...valid,paths:[{...valid.paths[0],points:[[10,-1],[50,40]]}]},{...valid,paths:[{...valid.paths[0],color:'url(javascript:evil)'}]},{...valid,note:'x'.repeat(181)}])assert.deepEqual(readMarkup(JSON.stringify(invalid)),{note:'',paths:[]});
});
