import assert from 'node:assert/strict';
import test from 'node:test';
import {teamMetric,teamShooting} from '../lib/match-team-metrics';
import type {BoxData} from '../lib/live-boxscore';
type Person=BoxData['teams'][number]['players'][number];
const person=(extra:Partial<Person>={}):Person=>({id:'1',name:'Player',starter:true,onCourt:null,didNotPlay:false,minutes:'20',points:10,rebounds:0,assists:2,steals:0,blocks:0,turnovers:1,fouls:0,fieldGoals:'4-10',threes:'1-3',freeThrows:'1-2',plusMinus:0,...extra});
const team=(players:Person[])=>({code:'LAL',name:'Lakers',score:10,players});
test('team rates weight attempts, preserve recorded zero and keep missing totals unknown',()=>{
 assert.equal(teamShooting(team([person(),person({fieldGoals:'1-2'})]),'fieldGoals')?.rate,5/12*100);
 assert.equal(teamMetric(team([person(),person({rebounds:3})]),'rebounds'),3);
 assert.equal(teamMetric(team([person()]),'rebounds'),0);
 assert.equal(teamMetric(team([person(),person({rebounds:null})]),'rebounds'),null);
 assert.equal(teamMetric(team([]),'rebounds'),null);
});
test('missing shooting, malformed pairs and no attempts never become a fake percentage',()=>{
 assert.equal(teamShooting(team([person({threes:null})]),'threes'),null);
 assert.equal(teamShooting(team([person({threes:'4-3'})]),'threes'),null);
 assert.equal(teamShooting(team([person({threes:'bad'})]),'threes'),null);
 assert.deepEqual(teamShooting(team([person({threes:'0-0'})]),'threes'),{made:0,attempts:0,rate:null});
 assert.deepEqual(teamShooting(team([person({threes:'0-3'})]),'threes'),{made:0,attempts:3,rate:0});
 assert.equal(teamShooting(team([person({didNotPlay:true,threes:null}),person()]),'threes')?.made,1);
});
