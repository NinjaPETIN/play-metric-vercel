import test from 'node:test';
import assert from 'node:assert/strict';
import {database,databaseClient} from '../lib/database-env';
import {saveCloudTab,readCloudTabs,closeCloudTab} from '../lib/analysis-tab-store';
process.env.TURSO_DATABASE_URL='file::memory:';
test('cloud analyses isolate accounts, retain exact filters, bound tabs and close without changing other accounts',async()=>{
 await database.prepare('create table provider_cache(key text primary key,payload text not null,expires_at text not null)').run();
 const tab=(id:string)=>({id,name:'LeBron James',market:'points' as const,path:'/jugadores/lebron-james?stat=points&season=2026&line=19.5&last=5&venue=home&sample=0022600101,0022600102&teammate=123&teammateMode=without',at:Date.now()});
 await saveCloudTab('alice',tab('2544'));assert.equal((await readCloudTabs('bob')).length,0);assert.match((await readCloudTabs('alice'))[0].path,/line=19.5/);assert.match((await readCloudTabs('alice'))[0].path,/teammateMode=without/);
 await saveCloudTab('bob',tab('2544'));await closeCloudTab('alice','2544');assert.equal((await readCloudTabs('alice')).length,0);assert.equal((await readCloudTabs('bob')).length,1);
 for(let i=1;i<=12;i++)await saveCloudTab('alice',tab(String(i)));assert.equal((await readCloudTabs('alice')).length,8);
 const limits={tabs:24,days:30},at=Date.now();for(let i=1;i<=26;i++)await saveCloudTab('elite',tab(String(i)),at,limits);assert.equal((await readCloudTabs('elite',at,limits)).length,24);assert.equal((await readCloudTabs('elite',at+29*86400000,limits)).length,24);assert.equal((await readCloudTabs('elite',at+31*86400000,limits)).length,0);
 await assert.rejects(saveCloudTab('alice',{...tab('2'),path:'https://evil.test/?token=secret'}));databaseClient().close();
});
