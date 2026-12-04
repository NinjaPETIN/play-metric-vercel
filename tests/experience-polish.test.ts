import {test} from 'node:test';
import assert from 'node:assert/strict';
import {comparisonCoverage,alignComparisonPeriod} from '../lib/comparison-coverage';
import {readNavigationPosition} from '../lib/navigation-position';
import {wrapCardText} from '../lib/card-text';
import type {Game} from '../lib/analytics';
const game=(date:string,points?:number)=>({date,points,played:true,minutes:30}) as Game;
test('comparison alignment uses real valid data and never fills missing games or mutates samples',()=>{
 const samples=[[game('2026-11-10',20),game('2026-11-12',30),game('2026-11-14',15)],[game('2026-11-11',10),game('2026-11-13',0),game('2026-11-20')]];
 const before=JSON.stringify(samples),coverage=comparisonCoverage(samples,'points');assert.equal(coverage.different,true);assert.deepEqual(coverage.overlap,{from:'2026-11-11',to:'2026-11-13'});
 const aligned=alignComparisonPeriod(samples,'points');assert.deepEqual(aligned.map(rows=>rows.map(g=>g.date)),[['2026-11-12'],['2026-11-11','2026-11-13']]);assert.equal(JSON.stringify(samples),before);
 assert.equal(comparisonCoverage([samples[0],[]],'points').overlap,null);
 assert.deepEqual(alignComparisonPeriod([[game('2026-10-01',1)],[game('2026-11-01',1)]],'points'),[[],[]]);
});
test('return positions validate age, bounds and safe anchors without losing valid pixel fallback',()=>{
 const now=100000000,p={windowY:320,mainY:100,at:now-100,anchor:'123:points',offset:-20};assert.deepEqual(readNavigationPosition(JSON.stringify(p),now),p);
 for(const invalid of [{...p,at:now-86400000},{...p,at:now+120000},{...p,windowY:-1},{...p,mainY:1e8}])assert.equal(readNavigationPosition(JSON.stringify(invalid),now),null);
 assert.deepEqual(readNavigationPosition(JSON.stringify({...p,anchor:'<script>'}),now),{windowY:320,mainY:100,at:now-100});assert.equal(readNavigationPosition('broken',now),null);
});
test('export wrapping preserves complete context, long names and unbroken words within the available width',()=>{
 const text='Temporada regular · 20 partidos · Con compañero de nombre largo · Mínimo 24 minutos',lines=wrapCardText(text,24,s=>s.length);
 assert.equal(lines.join(' '),text);assert.ok(lines.every(line=>line.length<=24));assert.deepEqual(wrapCardText('ABCDEFGHIJK',4,s=>s.length),['ABCD','EFGH','IJK']);assert.deepEqual(wrapCardText('texto',0,s=>s.length),[]);
});
