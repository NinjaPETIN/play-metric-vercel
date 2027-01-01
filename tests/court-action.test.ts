import test from 'node:test';
import assert from 'node:assert/strict';
import {courtAction} from '../lib/court-action';
import {recentCourt} from '../lib/recent-court';
import type {CourtPlay} from '../lib/court-playback';

const teams=['LAL','BOS'];
const miss:CourtPlay={id:'miss',text:'Player misses 12-foot jump shot',period:1,clock:'4:12',awayScore:10,homeScore:8,team:'LAL',athleteId:'1',shot:{made:false,value:2},shotLocation:{x:36,y:6}};
const rebound:CourtPlay={...miss,id:'rebound',text:'Player defensive rebound',team:'BOS',athleteId:'2',shot:null,shotLocation:null,playLocation:{x:29,y:4}};

test('a defensive rebound replaces the missed shot with its own reported position at the defended basket',()=>{
 const event=recentCourt([miss,rebound],teams);
 assert.equal(event.shot,null);assert.equal(event.activity?.kind,'rebound');assert.equal(event.activity?.basketTeam,'LAL');
 assert.deepEqual(event.activity?.location,{x:29,y:4});assert.notDeepEqual(event.activity?.location,miss.shotLocation);
 assert.equal(event.activity?.play.id,'rebound');
 assert.equal(courtAction([{...rebound,text:'Player offensive rebound'}],teams)?.basketTeam,'BOS');
});

test('unknown rebound positions never reuse a prior shot, fabricate a coordinate or orient an unknown team',()=>{
 assert.equal(courtAction([miss,{...rebound,playLocation:null}],teams)?.location,null);
 assert.equal(courtAction([miss,{...rebound,playLocation:undefined}],teams)?.location,null);
 assert.equal(courtAction([{...rebound,team:null}],teams)?.location,null);
 assert.equal(courtAction([{...rebound,team:'NYK'}],teams)?.location,null);
 assert.equal(courtAction([{...rebound,text:'Team rebound'}],teams)?.location,null);
 assert.equal(courtAction([miss,{...rebound,text:'Team rebound',athleteId:null}],teams)?.basketTeam,'LAL');
 assert.equal(courtAction([miss,{...rebound,period:2,text:'Team rebound'}],teams)?.location,null);
});

test('new scoring, timeouts and period changes clear the rebound marker; possession changes keep their own action',()=>{
 const made={...miss,id:'made',shot:{made:true,value:2 as const},text:'Player makes jump shot'};
 assert.equal(recentCourt([rebound,made],teams).activity,null);
 assert.equal(recentCourt([rebound,{...rebound,id:'timeout',text:'Full timeout'}],teams).activity,null);
 assert.equal(recentCourt([rebound,{...rebound,id:'end',text:'End of Game'}],teams).activity,null);
 assert.equal(courtAction([{...rebound,text:'Player lost ball turnover (Opponent steals)'}],teams)?.kind,'turnover');
 assert.equal(courtAction([{...rebound,text:'Player lost ball turnover (Opponent steals)'}],teams)?.basketTeam,'BOS');
 assert.equal(courtAction([{...rebound,text:'Player steals'}],teams)?.basketTeam,'LAL');
});
