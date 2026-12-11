import test from 'node:test';import assert from 'node:assert/strict';
import {summarizeAdminSync} from '../lib/admin-sync-types';
import {readAdminSync} from '../lib/admin-sync';
import {GET} from '../app/api/admin/sync-status/route';
import {database} from '../lib/database-env';
const now=Date.parse('2026-12-10T03:30:00Z');
const report=(feed:string,values:object={})=>({key:'pm:sync:'+feed,payload:JSON.stringify({checkedAt:'2026-12-10T03:20:00Z',status:'ready',updated:13,failed:0,...values})});
test('admin sync notices distinguish failures, pending games, delays and missing checks',()=>{
 assert.equal(summarizeAdminSync([report('regular'),report('calendar')],now).status,'ready');
 const pending=summarizeAdminSync([report('regular',{status:'partial',failed:3}),report('calendar')],now);assert.equal(pending.status,'pending');assert.equal(pending.feeds[0].pending,3);
 assert.equal(summarizeAdminSync([report('regular',{status:'failed',failed:1}),report('calendar')],now).status,'failed');
 assert.equal(summarizeAdminSync([report('regular',{checkedAt:'2026-12-10T02:00:00Z'}),report('calendar')],now).status,'stale');
 assert.equal(summarizeAdminSync([],now).status,'unknown');
 assert.equal(summarizeAdminSync([report('regular',{checkedAt:'2026-12-11T03:20:00Z'}),report('calendar')],now).status,'unknown');
});
test('admin sync ignores malformed reports and never returns stored secrets or arbitrary fields',()=>{
 const result=summarizeAdminSync([{key:'pm:sync:regular',payload:'broken'},report('calendar',{secret:'PRIVATE',failed:-1,updated:999999})],now);assert.equal(result.feeds[1].pending,0);assert.equal(result.feeds[1].verified,0);assert.doesNotMatch(JSON.stringify(result),/PRIVATE|secret/);
});
test('sync status authorizes before touching storage and unauthenticated responses are private',async()=>{
 let reads=0;await assert.rejects(readAdminSync({authorize:async()=>{throw Error('Denied');},db:{prepare(){reads++;throw Error();},batch:database.batch}},now),/Denied/);assert.equal(reads,0);
 const previous=process.env.NEXT_PUBLIC_SUPABASE_URL;delete process.env.NEXT_PUBLIC_SUPABASE_URL;try{const response=await GET();assert.equal(response.status,403);assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(response.headers.get('Vary'),'Cookie');}finally{if(previous!==undefined)process.env.NEXT_PUBLIC_SUPABASE_URL=previous;}
});
