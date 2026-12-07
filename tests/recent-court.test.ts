import test from 'node:test';
import assert from 'node:assert/strict';
import {recentCourt} from '../lib/recent-court';
const shot={id:'1',text:'Player misses 27-foot three point jumper',period:1,clock:'1:50',awayScore:32,homeScore:26,team:'GSW',athleteId:'99',shotLocation:{x:25,y:27}};
test('a newer timeout without an athlete replaces an older shot; team belongs to the game',()=>{
 const timeout={...shot,id:'2',text:'Clippers Full timeout',clock:'1:35',team:'LAC',athleteId:null,shotLocation:null};
 const result=recentCourt([shot,timeout],['LAC','GSW']);
 assert.equal(result.action?.id,'2');assert.equal(result.timeout,true);assert.equal(result.timeoutTeam,'LAC');
 assert.equal(recentCourt([timeout,{...shot,id:'3',clock:'1:20'}],['LAC','GSW']).timeout,false);
});
test('official timeouts never invent a team, empty feeds are safe and technical violations are not timeouts',()=>{
 assert.equal(recentCourt([{...shot,text:'Official timeout',team:null}],['LAC','GSW']).timeoutTeam,null);
 assert.equal(recentCourt([{...shot,text:'Full timeout',team:'BOS'}],['LAC','GSW']).timeoutTeam,null);
 assert.equal(recentCourt([{...shot,text:'Excess timeout technical foul'}],['LAC','GSW']).timeout,false);
 assert.equal(recentCourt([shot],['LAC','GSW']).timeout,false);
 assert.equal(recentCourt([],['LAC','GSW']).action,undefined);
});

test('a newer non-shot replaces the previous shot instead of leaving old attempts on the live court',()=>{
 const miss={...shot,shot:{made:false,value:3 as const}};
 const rebound={...shot,id:'2',text:'Defensive rebound',clock:'1:49',shotLocation:null};
 const result=recentCourt([miss,rebound],['LAC','GSW']);
 assert.equal(result.action?.id,'2');
 assert.equal(result.shot,null);
 for(const text of ['Defensive rebound','Player shooting foul','Player enters the game','End of Game','End of the 4th Quarter'])assert.equal(recentCourt([miss,{...rebound,text}],['LAC','GSW']).shot,null);
 const made={...shot,id:'3',period:2,text:'Player makes layup',pointsAdded:2,shotLocation:null};
 assert.equal(recentCourt([miss,{...rebound,period:2}],['LAC','GSW']).shot,null);
 const basket=recentCourt([miss,made],['LAC','GSW']).shot;
 assert.equal(basket?.made,true);
 assert.equal(basket?.play.shotLocation,null);
});

test('only the exact newest shot is shown, including same-clock events and explicit non-shot classifications',()=>{
 const first={...shot,id:'first',shot:{made:false,value:3 as const}};
 const last={...shot,id:'last',shot:{made:true,value:2 as const},text:'Player makes layup'};
 assert.equal(recentCourt([first,last],['LAC','GSW']).shot?.play.id,'last');
 assert.equal(recentCourt([last,{...first,shot:null}],['LAC','GSW']).shot,null);
 assert.equal(recentCourt([first,{...last,text:'Full timeout',shot:null}],['LAC','GSW']).shot,null);
});
