import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homeHitBreakdown,homePersonalRows} from '../lib/workspace-home';
import {readHomeReturn} from '../lib/home-return';
import type {CatalogStat} from '../lib/catalog-summary';
test('home percentage details use observed counts including ties, without approximating missing data',()=>{
 const stat={n:10,hits:6,pushes:2,line:20,rate:.6} as CatalogStat;
 assert.deepEqual(homeHitBreakdown(stat),{n:10,above:6,equal:2,below:2,line:20});
 for(const patch of [{n:0},{hits:null},{pushes:null},{hits:11},{hits:-1},{pushes:5},{line:null},{n:2.5}])assert.equal(homeHitBreakdown({...stat,...patch}),null);
});
test('pinned home emphasizes selected players while exploration and following remain available',()=>{
 const rows=['3','1','2','4'].map(id=>({player:{id}}));
 assert.deepEqual(homePersonalRows(rows,['3','1'],'explore',false).rows.map(r=>r.player.id),['3','1']);
 assert.deepEqual(homePersonalRows(rows,['3','1'],'explore',true).rows.map(r=>r.player.id),['3','1','2','4']);
 assert.equal(homePersonalRows(rows,[],'explore',false).personal,false);
 assert.deepEqual(homePersonalRows(rows,['3'],'following',false).rows,rows);
 assert.deepEqual(homePersonalRows(rows,['missing'],'explore',false).rows,rows);
});
test('home return restores only bounded, recent numeric player and scroll state',()=>{
 const now=Date.now(),entry={player:'2544',scroll:924.5,at:now};assert.deepEqual(readHomeReturn(JSON.stringify(entry),now),entry);assert.deepEqual(readHomeReturn(JSON.stringify({...entry,offset:-80}),now),{...entry,offset:-80});
 for(const patch of [{player:'1"] script'},{player:2544},{scroll:-1},{scroll:1000001},{scroll:'100'},{offset:'20'},{offset:1000001},{at:now+120000},{at:now-1800000}])assert.equal(readHomeReturn(JSON.stringify({...entry,...patch}),now),null);
 assert.equal(readHomeReturn('{broken',now),null);
});
