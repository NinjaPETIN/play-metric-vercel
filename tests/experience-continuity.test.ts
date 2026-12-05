import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDraft,visualPatch,queuedVisualPatch,selectionFingerprint} from '../lib/experience-continuity';
import {equalizeComparisonCount,alignComparisonPeriod} from '../lib/comparison-coverage';
import {database,databaseClient} from '../lib/database-env';
import {readVisualPreferences,saveVisualPreferences} from '../lib/presentation-store';
import {saveWorkspaceHome,workspaceHome} from '../lib/workspace-store';
import type {Game} from '../lib/analytics';
process.env.TURSO_DATABASE_URL='file::memory:';
test('drafts reject corrupt, oversized, expired and future records while preserving a deliberate empty draft',()=>{
 const now=1000000000;assert.deepEqual(readDraft(JSON.stringify({text:'',at:now}),400,now),{text:'',at:now});
 for(const raw of ['bad','null',JSON.stringify({text:'x'.repeat(401),at:now}),JSON.stringify({text:'text',at:now-7*86400000}),JSON.stringify({text:'text',at:now+60001})])assert.equal(readDraft(raw,400,now),null);
});
test('visual changes and offline outboxes accept only known fields and bounded values',()=>{
 assert.deepEqual(visualPatch({text:'large',palette:'accessible'}),{text:'large',palette:'accessible'});
 for(const p of [{},null,[],{text:'enorme'},{density:'compact',userId:'another'},{palette:1},{constructor:'compact'}])assert.equal(visualPatch(p),null);
 const now=1000000000;assert.deepEqual(queuedVisualPatch(JSON.stringify({patch:{density:'compact'},at:now}),now),{density:'compact'});assert.equal(queuedVisualPatch(JSON.stringify({patch:{density:'compact'},at:now-7*86400000}),now),null);
 assert.equal(selectionFingerprint('player:123'),selectionFingerprint('player:123'));assert.notEqual(selectionFingerprint('player:123'),selectionFingerprint('player:124'));
});
test('equal comparison counts use the latest valid records, retain zero, omit missing values and never mutate the histories',()=>{
 const game=(date:string,points:number|null,played=true)=>({date,points,played,minutes:20}) as Game;
 const samples=[[game('2026-12-01',0),game('2026-12-03',20),game('2026-12-02',null),game('2026-12-04',10,false)],[game('2026-12-03',8),game('2026-12-02',15),game('2026-12-01',4)]];
 const before=JSON.stringify(samples),equal=equalizeComparisonCount(samples,'points');assert.deepEqual(equal.map(s=>s.map(g=>g.points)),[[20,0],[8,15]]);assert.equal(JSON.stringify(samples),before);
 const aligned=equalizeComparisonCount(alignComparisonPeriod(samples,'points'),'points');assert.deepEqual(aligned.map(s=>s.length),[2,2]);assert.deepEqual(equalizeComparisonCount([samples[0],[]],'points'),[[],[]]);
});
test('visual preferences merge concurrent field updates and remain isolated from another account and its home preference',async()=>{
 await database.prepare('create table provider_cache(key text primary key,payload text not null,expires_at text not null)').run();
 assert.equal(await readVisualPreferences('a'),null);await saveWorkspaceHome('a','calendar');
 await Promise.all([saveVisualPreferences('a',{density:'compact'}),saveVisualPreferences('a',{text:'large'}),saveVisualPreferences('a',{palette:'accessible'}),saveVisualPreferences('b',{palette:'standard'})]);
 assert.deepEqual(await readVisualPreferences('a'),{density:'compact',text:'large',palette:'accessible'});assert.deepEqual(await readVisualPreferences('b'),{density:'comfortable',text:'normal',palette:'standard'});assert.equal(await workspaceHome('a'),'calendar');
 databaseClient().close();
});
