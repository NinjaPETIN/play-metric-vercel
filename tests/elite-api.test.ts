import test from 'node:test';
import assert from 'node:assert/strict';
import {GET,POST} from '../app/api/account/elite/library/route';
import {POST as resolve} from '../app/api/account/elite/resolve/route';
import {POST as compare} from '../app/api/account/elite/comparison/route';
test('private Elite routes reject guests before parsing untrusted requests or reading database/provider',async()=>{const before=process.env.NEXT_PUBLIC_SUPABASE_URL;delete process.env.NEXT_PUBLIC_SUPABASE_URL;try{assert.equal((await GET()).status,401);for(const handler of [POST,resolve,compare]){const response=await handler(new Request('https://statlane.test/api/account/elite/library',{method:'POST',body:'not-json'}));assert.equal(response.status,401);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(response.headers.get('vary'),'Cookie');}}finally{if(before!==undefined)process.env.NEXT_PUBLIC_SUPABASE_URL=before;}});
