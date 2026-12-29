import test from 'node:test';
import assert from 'node:assert/strict';
import {homeWindow,activityWeight,impactScore} from '../lib/home-priority';
import {homeBaselineChanges} from '../lib/home-signals';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../lib/catalog-summary';
import type {Player} from '../lib/data';
import type {Game} from '../lib/analytics';
test('Common sample accepts L5, L10 and L20, rejecting invalid or corrupt saved values',()=>{
 assert.equal(homeWindow('5'),5);assert.equal(homeWindow('20'),20);for(const raw of [null,'0','30','bad'])assert.equal(homeWindow(raw),10);
});
test('Priority rewards actual per-game impact and recent activity rather than percentage alone',()=>{
 const p={catalogStats:{points:{lastGameDate:'2026-12-28',minutesAverage:30},rebounds:{lastGameDate:'2026-12-28',minutesAverage:30}}} as Player;
 assert.ok(impactScore(p,'points',5,10,'2026-12-28')>impactScore(p,'rebounds',.5,10,'2026-12-28'));
 const old={catalogStats:{points:{lastGameDate:'2026-11-28',minutesAverage:30}}} as Player;
 assert.ok(activityWeight(p,'points','2026-12-28')>activityWeight(old,'points','2026-12-28'));
 assert.equal(activityWeight(p,'points','2026-12-28'),1);
});
test('L20 has its own period, comparison and values while L10 minute qualification stays independent',()=>{
 const games=Array.from({length:50},(_,i)=>({date:new Date(Date.parse('2026-12-28T12:00:00Z')-i*86400000).toISOString().slice(0,10),played:true,minutes:i<10?30:10,points:i<20?25:15,rebounds:4,assists:3,threes:1,opponent:'BOS',home:true})) as Game[];
 const player={id:'1',name:'Jugador',team:'LAL',position:'SF',games,lines:{points:20.5}} as Player;
 const stat=summarizeCatalogPlayer(player,{...defaultCatalogOptions,last:20}).points!;
 assert.equal(stat.n,20);assert.equal(stat.recent?.length,20);assert.equal(stat.average,25);assert.equal(stat.windows?.['10'].minutesAverage,30);assert.equal(stat.minutesAverage,20);assert.equal(stat.comparison?.previousN,20);
 const rows=homeBaselineChanges([{...player,catalogStats:{points:stat}}],20,'up','2026-12-28');assert.equal(rows[0].recent.n,20);assert.equal(rows[0].recent.average,25);
});
