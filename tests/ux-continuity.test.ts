import test from 'node:test';
import assert from 'node:assert/strict';
import {readBrowserVisit} from '../lib/browser-visit';
import {livePresentation} from '../lib/live-presentation';
import type {LiveGame} from '../lib/live-scores';
test('browser return points are tab-local, bounded, expiring and specific to the exact filters',()=>{
 const now=100000000,visit={url:'/explorar?q=Curry',at:now,limit:80,selected:['2544','2544','201939','bad'],compact:true,scroll:850};
 const read=(patch={},url=visit.url)=>readBrowserVisit(JSON.stringify({...visit,...patch}),url,now);
 assert.deepEqual(read(),{...visit,selected:['2544','201939']});
 assert.equal(read({},'/explorar'),null);assert.equal(read({at:now-1800001}),null);assert.equal(read({at:now+6000}),null);
 assert.equal(read({limit:100000}),null);assert.equal(read({limit:1.5}),null);assert.equal(read({scroll:'500'}),null);assert.equal(read({compact:'true'}),null);
 assert.equal(readBrowserVisit('{broken',visit.url,now),null);
 assert.equal(read({scroll:-20})?.scroll,0);assert.equal(read({scroll:1000000})?.scroll,100000);
});
test('live labels distinguish a connection loss, halftime and a completed result',()=>{
 const game={state:'live',detail:'C2 · 5:00'} as LiveGame;
 assert.deepEqual(livePresentation(game,{fresh:true}),{label:'En vivo',tone:'live'});
 assert.deepEqual(livePresentation({...game,detail:'Entretiempo'},{fresh:true}),{label:'Entretiempo',tone:'break'});
 assert.deepEqual(livePresentation(game,{fresh:false,failed:true}),{label:'Reconectando',tone:'stale'});
 assert.deepEqual(livePresentation(game,{fresh:false}),{label:'Sin actualizar',tone:'stale'});
 assert.deepEqual(livePresentation({...game,state:'final'},{fresh:false,failed:true}),{label:'Final',tone:'final'});
 assert.equal(livePresentation({...game,state:'scheduled'},{fresh:true}).label,'Próximo');
 assert.equal(livePresentation({...game,state:'postponed'},{fresh:true}).label,'Postergado');
});
