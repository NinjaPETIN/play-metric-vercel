import {test} from 'node:test';
import assert from 'node:assert/strict';
import {databaseClient} from '../lib/database-env';
import {ensureSocialUser,readCommunity,writeCommunity,socialActionSchema} from '../lib/community-store';
import {NotebookStore} from '../lib/notebook-store';
import type {NotebookPick} from '../lib/notebook';
process.env.TURSO_DATABASE_URL='file::memory:';
test('community publishes only owned original readings, keeps snapshots immutable and honors blocks and deletion',async()=>{
 const db=databaseClient();await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');const store=new NotebookStore(db),now=Date.now(),pick={id:'0022600001:2544:points',player:{id:'2544',name:'LeBron James',team:'LAL'},game:{id:'0022600001',home:'LAL',away:'BOS',date:new Date(now).toISOString().slice(0,10),startsAt:new Date(now+3600000).toISOString()},projection:28,line:24.5,side:'over',market:'points',n:10,recent:[],season:2026,sourceAt:new Date(now-60000).toISOString()} as unknown as NotebookPick;
 try{await ensureSocialUser('a','Alice');await ensureSocialUser('b','Bob');const row=await store.save('a',pick);await assert.rejects(()=>writeCommunity('b',{action:'post',body:'Not mine',notebookKey:row.key}),{status:400});assert.equal(socialActionSchema.safeParse({action:'post',body:'Forged',notebookKey:row.key,pick:{projection:999}}).success,false);
 await Promise.all([writeCommunity('a',{action:'post',body:'Mi lectura original',notebookKey:row.key}),writeCommunity('a',{action:'post',body:'Retry',notebookKey:row.key})]);const posts=(await readCommunity('b',{view:'feed'})).entries!;assert.equal(posts.length,1);assert.equal(posts[0].reading?.pick.projection,28);assert.equal(posts[0].reading?.savedAt,row.savedAt);
 assert.equal(posts[0].reading?.pick.availability,undefined);assert.deepEqual(posts[0].reading?.pick.notes,[]);
 await writeCommunity('a',{action:'edit',entryId:posts[0].id,body:'Comentario actualizado'});await store.save('a',{...pick,projection:999});assert.equal((await readCommunity('b',{view:'feed'})).entries![0].reading?.pick.projection,28);
 await writeCommunity('b',{action:'block',target:'a',enabled:true});assert.equal((await readCommunity('b',{view:'post',entryId:posts[0].id})).entries?.length,0);await writeCommunity('b',{action:'block',target:'a',enabled:false});await writeCommunity('a',{action:'delete',entryId:posts[0].id});assert.equal((await readCommunity('b',{view:'post',entryId:posts[0].id})).entries?.length,0);
 }finally{db.close();}
});
