import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {NotebookStore} from '../lib/notebook-store';
import type {NotebookPick} from '../lib/notebook';
test('notebook snapshots are immutable, bounded, idempotent under concurrent saves and private per account',async()=>{
 const db=createClient({url:'file::memory:'});await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');
 const store=new NotebookStore(db),pick={id:'0022600001:2544:points',projection:31.8,line:29.5,version:'libreta-v1'} as NotebookPick;
 try{
  await Promise.all(Array.from({length:5},()=>store.save('a',pick)));assert.equal((await store.list('a')).length,1);assert.equal((await store.list('b')).length,0);
  const duplicate=await store.save('a',{...pick,projection:999,line:100});assert.equal(duplicate.pick.projection,31.8);assert.equal(duplicate.pick.line,29.5);
  await store.save('b',pick);await store.remove('a',pick.id);assert.equal((await store.list('a')).length,0);assert.equal((await store.list('b')).length,1);
  await Promise.all(Array.from({length:102},(_,i)=>store.save('c',{...pick,id:String(i)}).catch(e=>{assert.equal(e.status,409);})));assert.equal((await store.list('c')).length,100);
 }finally{db.close();}
});
