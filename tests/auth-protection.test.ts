import test from 'node:test';
import assert from 'node:assert/strict';
process.env.TURSO_DATABASE_URL='file::memory:';
const {database}=await import('../lib/database-env');
const {authEmail,newPasswordError,issueRecoveryGrant,recoveryGrantValid,claimRecoveryGrant,authRequestAllowed,recoveryLifetime,oauthSignIn}=await import('../lib/auth-protection');

test('password recovery validates addresses and confirmation without trimming passwords or retaining credentials',()=>{
 assert.equal(authEmail('  Preview@Example.test  '),'preview@example.test');
 for(const value of [null,'bad','x'.repeat(260)+'@example.test',new File(['a'],'email')])assert.equal(authEmail(value),null);
 assert.match(newPasswordError('short','short'),/12 caracteres/);
 assert.match(newPasswordError('x'.repeat(73),'x'.repeat(73)),/demasiado larga/);
 assert.match(newPasswordError('é'.repeat(37),'é'.repeat(37)),/demasiado larga/);
 assert.equal(newPasswordError('é'.repeat(36),'é'.repeat(36)),'');
 assert.match(newPasswordError('a long passphrase','different'),/no coinciden/);
 assert.equal(newPasswordError(' Una frase larga ',' Una frase larga '),'');
});
test('recovery grants are server stored, expire, isolate accounts and can be consumed once under concurrency',async()=>{
 await database.prepare('CREATE TABLE provider_cache(key TEXT PRIMARY KEY,payload TEXT NOT NULL,expires_at TEXT NOT NULL)').run();
 const now=Date.now(),token=await issueRecoveryGrant('alice',now);
 assert.equal(token.length,64);assert.equal(await recoveryGrantValid(token,'alice',now),true);
 assert.equal(await recoveryGrantValid(token,'bob',now),false);assert.equal(await claimRecoveryGrant(token,'bob',now),false);
 const rows=await database.prepare('SELECT key,payload FROM provider_cache').all<{key:string;payload:string}>();
 assert.equal(JSON.stringify(rows.results).includes(token),false);
 const claims=await Promise.all(Array.from({length:8},()=>claimRecoveryGrant(token,'alice',now)));
 assert.equal(claims.filter(Boolean).length,1);assert.equal(await recoveryGrantValid(token,'alice',now),false);
 const expired=await issueRecoveryGrant('alice',now);assert.equal(await recoveryGrantValid(expired,'alice',now+recoveryLifetime*1000),false);assert.equal(await claimRecoveryGrant(expired,'alice',now+recoveryLifetime*1000),false);
 for(const malformed of [undefined,'','a'.repeat(63),"' OR 1=1 --"])assert.equal(await claimRecoveryGrant(malformed,'alice',now),false);
});
test('shared authentication budgets bound reset and password attempts without storing raw email or connection',async()=>{
 const now=Date.now(),email='rate@example.test',ip='192.0.2.42';
 const results=await Promise.all(Array.from({length:8},()=>authRequestAllowed(email,'recovery',ip,now)));
 assert.equal(results.filter(Boolean).length,4);assert.equal(await authRequestAllowed(email,'password',ip,now),true);
 assert.equal(await authRequestAllowed('other@example.test','recovery',ip,now),true);
 const counters=await database.prepare("SELECT key,payload FROM provider_cache WHERE key LIKE 'pm:limit:metrics:auth:%'").all();
 assert.equal(JSON.stringify(counters.results).includes(email),false);assert.equal(JSON.stringify(counters.results).includes(ip),false);
});

test('normal callback accepts verified OAuth methods and rejects legacy email links or user metadata',()=>{
 assert.equal(oauthSignIn({amr:[{method:'oauth'}]}),true);
 for(const value of [null,{}, {amr:null}, {amr:['oauth']}, {amr:[{method:'otp'}]}, {amr:[{method:'magiclink'}]}, {user_metadata:{provider:'google'}}, {app_metadata:{provider:'google'},amr:[{method:'otp'}]}])assert.equal(oauthSignIn(value),false);
});

test('signup has its own bounded counter and never consumes password attempts',async()=>{
 const now=Date.now(),email='signup@example.test';
 const attempts=await Promise.all(Array.from({length:7},()=>authRequestAllowed(email,'signup','signup-local',now)));
 assert.equal(attempts.filter(Boolean).length,4);assert.equal(await authRequestAllowed(email,'password','signup-local',now),true);
});
