import {test} from 'node:test';
import assert from 'node:assert/strict';
import {databaseClient} from '../lib/database-env';
import {ensureSocialUser,readCommunity,writeCommunity} from '../lib/community-store';
process.env.TURSO_DATABASE_URL='file::memory:';
test('community search respects content type, literal wildcards, deletion, blocks and private saves',async()=>{
 try{
  await ensureSocialUser('alice','Alice');await ensureSocialUser('bob','Bob');
  await writeCommunity('alice',{action:'profile',name:'Alice NBA',handle:'alice_nba',bio:''});
  await writeCommunity('alice',{action:'post',body:'Rotación de Boston: 100% contexto'});
  const plain=(await readCommunity('bob',{view:'feed'})).entries![0];
  await writeCommunity('alice',{action:'post',body:'Rotación y minutos',link:'/jugadores/lebron-james?stat=points&season=2026&line=20.5'});
  const analysis=(await readCommunity('bob',{view:'feed'})).entries![0];
  await writeCommunity('alice',{action:'chat',channel:'nba',body:'Rotación en chat'});
  await writeCommunity('bob',{action:'reaction',entryId:analysis.id,kind:'save',enabled:true});
  assert.equal((await readCommunity('bob',{view:'search',search:'Rotación'})).entries?.length,2);
  assert.deepEqual((await readCommunity('bob',{view:'search',search:'Rotación',kind:'analysis'})).entries?.map(e=>e.id),[analysis.id]);
  assert.deepEqual((await readCommunity('bob',{view:'search',search:'100%'})).entries?.map(e=>e.id),[plain.id]);
  assert.deepEqual((await readCommunity('bob',{view:'search',search:'%',kind:'posts'})).entries?.map(e=>e.id),[plain.id]);
  assert.equal((await readCommunity('bob',{view:'search',search:"%' OR 1=1 --"})).entries?.length,0);
  const people=(await readCommunity('bob',{view:'search',kind:'people',search:'alice_nba'})).people!;
  assert.equal(people.length,1);assert.equal(people[0].id,'alice');assert.equal('email' in people[0],false);
  await writeCommunity('bob',{action:'block',target:'alice',enabled:true});
  for(const kind of ['posts','analysis','people'] as const){const result=await readCommunity('bob',{view:'search',search:'Alice',kind});assert.equal((result.entries??result.people)?.length,0);}
  await writeCommunity('bob',{action:'block',target:'alice',enabled:false});await writeCommunity('alice',{action:'delete',entryId:analysis.id});
  assert.equal((await readCommunity('bob',{view:'search',kind:'analysis'})).entries?.length,0);
  await assert.rejects(readCommunity('bob',{view:'search',search:'a'.repeat(61)}),{status:400});
 }finally{databaseClient().close();}
});
