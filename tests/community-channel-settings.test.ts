import {test} from 'node:test';
import assert from 'node:assert/strict';
import {databaseClient} from '../lib/database-env';
import {ensureSocialUser,readCommunity,writeCommunity,socialActionSchema} from '../lib/community-store';
process.env.TURSO_DATABASE_URL='file::memory:';
test('muting a channel suppresses its notices, preserves reading and isolates preferences by account and channel',async()=>{
 try{
  for(const id of ['alice','bob'])await ensureSocialUser(id,id);
  assert.equal(socialActionSchema.safeParse({action:'channel-preference',channel:'private',muted:true}).success,false);
  assert.equal(socialActionSchema.safeParse({action:'channel-preference',channel:'nba',muted:true,userId:'alice'}).success,false);
  await writeCommunity('alice',{action:'chat',channel:'nba',body:'Mensaje NBA'});
  await writeCommunity('bob',{action:'channel-preference',channel:'nba',muted:true});
  let status=await readCommunity('bob',{view:'chat-status',channel:'nba',after:0});assert.equal(status.unread,0);assert.equal(status.channelMuted,true);assert.ok(status.latest);
  const chat=await readCommunity('bob',{view:'chat',channel:'nba'});assert.equal(chat.entries?.length,1);assert.deepEqual(chat.mutedChannels,['nba']);assert.equal(chat.canPost,true);
  assert.deepEqual((await readCommunity('alice',{view:'chat',channel:'nba'})).mutedChannels,[]);
  await writeCommunity('alice',{action:'chat',channel:'general',body:'Mensaje general'});
  assert.equal((await readCommunity('bob',{view:'chat-status',channel:'general',after:0})).unread,1);
  await writeCommunity('bob',{action:'chat',channel:'nba',body:'Se puede conversar en silencio'});
  await writeCommunity('bob',{action:'channel-preference',channel:'nba',muted:false});
  status=await readCommunity('bob',{view:'chat-status',channel:'nba',after:0});assert.equal(status.unread,1);assert.equal(status.channelMuted,false);
  for(let i=0;i<105;i++)await writeCommunity('alice',{action:'chat',channel:'nba',body:'Mensaje '+i});
  assert.equal((await readCommunity('bob',{view:'chat-status',channel:'nba',after:0})).unread,100);
 }finally{databaseClient().close();}
});
