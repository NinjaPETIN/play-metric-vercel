import test from 'node:test';
import assert from 'node:assert/strict';
import {resultInfluence} from '../lib/result-influence';
import {matchComparisonContext} from '../lib/comparison-coverage';
import {captureSharedAnalysis,readSharedAnalysis,sharedScope} from '../lib/shared-analysis';
import {canonicalAnalysisPath} from '../lib/workspace-state';
import {lineSensitivity} from '../lib/trend-insights';
import type {Game} from '../lib/analytics';
const game=(points:number,minutes=30,home=true,id=String(points)):Game=>({gameId:id,date:'2026-12-01',opponent:'BOS',home,played:true,minutes,points,rebounds:0,assists:0,threes:0});
test('influence keeps zero, ignores missing data and measures each leave-one-out average independently',()=>{
 const sample=[game(0),game(10),game(50),{...game(100),played:false}];const d=resultInfluence(sample,'points');assert.equal(d.n,3);assert.equal(d.average,20);assert.equal(d.median,10);assert.equal(d.drivers[0].result,50);assert.equal(d.drivers[0].without,5);assert.equal(d.drivers[0].change,-15);assert.equal(sample[0].points,0);assert.equal(resultInfluence(sample,'steals').n,0);assert.equal(resultInfluence([game(10)],'points').drivers.length,0);
});
test('context matching retains equal real counts in every minutes/locality bucket without reusing games',()=>{
 const a=[game(1,31,true,'a'),game(2,32,true,'b'),game(3,36,false,'c'),game(4,10,true,'d')];const b=[game(5,34,true,'e'),game(6,39,false,'f'),game(7,39,false,'g')];const d=matchComparisonContext([a,b],'points');assert.deepEqual(d.samples.map(s=>s.length),[2,2]);assert.deepEqual(d.samples.map(s=>s.filter(g=>g.home).length),[1,1]);for(const sample of d.samples)assert.equal(new Set(sample.map(g=>g.gameId)).size,sample.length);assert.equal(a.length,4);assert.deepEqual(matchComparisonContext([a,[game(10,50)]],'points').samples,[[],[]]);assert.equal(matchComparisonContext([a,b],'steals').buckets.length,0);assert.equal(matchComparisonContext([a],'points').samples[0].length,0);
});
test('shared summaries survive safe community links and distinguish changed selection from corrected values',()=>{
 const now=Date.parse('2026-12-05T12:00:00Z'),games=[game(0),game(10)];const snapshot=captureSharedAnalysis('1',games,'points',5,'over','custom',now);assert.deepEqual(readSharedAnalysis(JSON.stringify(snapshot),now),snapshot);assert.equal(sharedScope('1',[...games].reverse(),'points',5,'over'),snapshot.scope);assert.equal(sharedScope('1',[game(1,30,true,'0'),game(11,30,true,'10')],'points',5,'over'),snapshot.scope);assert.notEqual(sharedScope('1',games,'points',6,'over'),snapshot.scope);const path=canonicalAnalysisPath('/jugadores/1?stat=points&line=5&season=2026&shared=1&sharedSummary='+encodeURIComponent(JSON.stringify(snapshot)));assert.ok(path);assert.deepEqual(readSharedAnalysis(new URL(path,'https://statlane.invalid').searchParams.get('sharedSummary'),now),snapshot);
 for(const bad of [{...snapshot,n:1.5},{...snapshot,hits:3},{...snapshot,average:null},{...snapshot,at:'bad'},{...snapshot,at:new Date(now+120000).toISOString()},{...snapshot,scope:'<script>'}])assert.equal(readSharedAnalysis(JSON.stringify(bad),now),null);assert.equal(readSharedAnalysis('x'.repeat(901)),null);
});
test('sensitivity includes half-point neighbors, preserves ties, and stays within valid line bounds',()=>{const rows=lineSensitivity([game(0),game(5),game(6)],'points',5,'over');assert.ok(rows.some(r=>r.line===4.5));assert.ok(rows.some(r=>r.line===5.5));assert.equal(rows.find(r=>r.line===5)!.pushes,1);assert.ok(lineSensitivity([game(1)],'points',200,'under').every(r=>r.line<=200));});
