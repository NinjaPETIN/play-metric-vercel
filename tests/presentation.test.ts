import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPresentation,defaultPresentation,moveHomeBlock} from '../lib/presentation';
import {searchGames} from '../lib/search-games';
import {canonicalAnalysisPath} from '../lib/workspace-state';
import type {Calendar} from '../lib/nba-snapshot';
test('presentation preferences recover corrupt values, preserve hidden blocks and never duplicate or mutate ordering',()=>{
 assert.deepEqual(readPresentation('invalid'),defaultPresentation);
 const p=readPresentation(JSON.stringify({density:'compact',text:'large',palette:'accessible',order:['news','news','unknown','trends'],hidden:['favorites','invalid','favorites']}));
 assert.deepEqual(p,{density:'compact',text:'large',palette:'accessible',order:['news','trends','schedule','favorites'],hidden:['favorites']});
 assert.deepEqual(moveHomeBlock(p.order,'schedule',-1),['news','schedule','trends','favorites']);assert.deepEqual(p.order,['news','trends','schedule','favorites']);
 assert.deepEqual(moveHomeBlock(p.order,'news',-1),p.order);assert.equal(readPresentation('{"text":"giant","palette":"injected"}').text,'normal');
});
test('global game search ranks live, upcoming and finished matches and matches full team names without changing the calendar',()=>{
 const game=(id:string,date:string,status:number)=>({id,date,status,home:'BOS',away:'LAL',homeName:'Boston Celtics',awayName:'Los Angeles Lakers'}) as Calendar['games'][number];
 const games=[game('1','2026-11-20',3),game('2','2026-12-05',1),game('3','2026-12-04',2),game('4','2026-12-03',3)],before=JSON.stringify(games);
 assert.deepEqual(searchGames(games,'lakers',new Date('2026-12-04T15:00:00Z')).map(g=>g.id),['3','2','4','1']);
 assert.equal(searchGames(games,'Boston Celtics').length,4);assert.equal(searchGames(games,'no existe').length,0);assert.equal(searchGames(games,'a').length,0);assert.equal(JSON.stringify(games),before);
});
test('shared analysis metadata preserves its exact line and filters without allowing external destinations',()=>{
 const path=canonicalAnalysisPath('/jugadores/lebron-james?stat=points&line=23.5&season=2026&side=under&last=20&venue=away&minutes=24&shared=1');assert.ok(path);
 const q=new URL(path!,'https://statlane.invalid').searchParams;assert.equal(q.get('shared'),'1');assert.equal(q.get('line'),'23.5');assert.equal(q.get('side'),'under');assert.equal(q.get('minutes'),'24');
 assert.equal(canonicalAnalysisPath('https://example.com/jugadores/lebron-james?shared=1'),null);
});
