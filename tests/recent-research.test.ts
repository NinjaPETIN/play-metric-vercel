import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recentResearch} from '../lib/recent-research';
import {parseResearchSelection} from '../lib/editorial-research';
test('recent analysis retains actual filters and removes unknown and private URL parameters',()=>{
 const now=Date.parse('2026-12-28T12:00:00Z'),entry=recentResearch(JSON.stringify({path:'/mesa?players=2544&stat=rebounds&last=5&season=2026&venue=away&opponent=BOS&minutes=20&line=8.5&side=under&from=2026-12-01&sample=0022600101&board=private&unknown=secret',name:' LeBron James ',at:now}),now)!;
 assert.equal(entry.name,'LeBron James');assert.ok(!entry.path.includes('private'));assert.ok(!entry.path.includes('secret'));const selection=parseResearchSelection(new URL(entry.path,'https://statlane.invalid').searchParams);assert.equal(selection.market,'rebounds');assert.equal(selection.last,5);assert.equal(selection.venue,'away');assert.equal(selection.opponent,'BOS');assert.equal(selection.minutes,20);assert.equal(selection.line,8.5);assert.equal(selection.side,'under');assert.deepEqual(selection.sample,['0022600101']);
});
test('recent analysis rejects redirects, stale or malformed records and invalid player selections',()=>{
 const now=Date.now(),valid={path:'/mesa?players=2544',name:'Jugador',at:now};
 for(const patch of [{path:'https://example.com/mesa?players=2544'},{path:'//example.com/mesa?players=2544'},{path:'/mesa?players=wrong'},{path:'/mesa?players=2544\\evil'},{at:now+120000},{at:now-7*86400000},{name:''},{name:'a'.repeat(101)}])assert.equal(recentResearch(JSON.stringify({...valid,...patch}),now),null);
 assert.equal(recentResearch('not JSON',now),null);
});
