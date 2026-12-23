import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
process.env.TURSO_DATABASE_URL='file::memory:';process.env.COLLECTOR_SECRET='s'.repeat(64);
const {database,databaseClient}=await import('../lib/database-env');
const {POST}=await import('../app/api/support/route');
const {POST:adminPost}=await import('../app/api/admin/support-requests/route');
const {readSupportRequests,resolveSupport}=await import('../lib/support-requests');
const input=()=>({id:randomUUID(),kind:'baja',name:'Persona de prueba',email:'PERSONA@example.test',message:'Solicito gestionar la baja del servicio.',accepted:true,website:''});
const request=(data:unknown,origin='https://example.test')=>new Request('https://example.test/api/support',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
test('public support validates origin, bounded fields and honeypot without conditioning rights on optional consent before accepting a request',async()=>{
 assert.equal((await POST(request(input(),'https://other.test'))).status,403);
 for(const data of [{...input(),accepted:"yes"},{...input(),email:'bad'},{...input(),message:'x'},{...input(),message:'x'.repeat(2001)},{...input(),extra:'field'},{...input(),website:'spam.test'}])assert.equal((await POST(request(data))).status,400);
 assert.equal((await adminPost(request({id:randomUUID(),status:'resolved'}))).status,401);
});
test('public requests are idempotent, private and visible only to the administrative store',async()=>{
 const data=input(),responses=await Promise.all(Array.from({length:4},()=>POST(request(data))));assert.ok(responses.every(r=>r.status===200));
 const bodies=await Promise.all(responses.map(r=>r.json() as Promise<{receipt:string}>));assert.equal(new Set(bodies.map(b=>b.receipt)).size,1);assert.match(bodies[0].receipt,/^SL-/);
 assert.ok(responses.every(r=>r.headers.get('cache-control')==='private, no-store'));assert.doesNotMatch(JSON.stringify(bodies),/example.test|Persona|Solicito/);
 const rows=await readSupportRequests();assert.equal(rows.length,1);assert.equal(rows[0].email,'persona@example.test');assert.equal(rows[0].status,'pending');
 assert.equal((await POST(request({...data,message:'Este envío contiene datos distintos.'}))).status,409);
 await resolveSupport(data.id,'resolved');assert.equal((await readSupportRequests())[0].status,'resolved');
 assert.equal((await POST(request({...data,accepted:false}))).status,200,'No optional consent is needed to exercise a right, and retry does not reopen a resolved request');assert.equal((await readSupportRequests())[0].status,'resolved');
});
test('public submissions remain bounded when request IDs rotate and old records are excluded',async()=>{
 await database.prepare("delete from provider_cache where key like 'pm:limit:metrics:support:%'").run();
 for(let i=0;i<5;i++)assert.equal((await POST(request({...input(),kind:i%2?'arrepentimiento':'acceso'}))).status,200);
 assert.equal((await POST(request(input()))).status,429);
 assert.equal((await readSupportRequests()).length,6);
 await database.prepare("update provider_cache set expires_at='2000-01-01' where key like 'sl:support:request:%'").run();assert.deepEqual(await readSupportRequests(),[]);databaseClient().close();
});
