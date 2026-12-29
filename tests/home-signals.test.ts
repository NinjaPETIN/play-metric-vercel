import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../lib/catalog-summary';
import {homeStreaks,homeBaselineChanges,homeMatchups,defenseContext} from '../lib/home-signals';
import type {Player} from '../lib/data';
import type {Game} from '../lib/analytics';
import type {CalendarGame} from '../lib/calendar-live';
const history=(values:number[])=>values.map((points,i)=>({date:'2026-12-'+String(28-i).padStart(2,'0'),team:'LAL',opponent:'BOS',home:true,played:true,minutes:30,points,rebounds:4,assists:5,threes:1}) as Game);
const person=(values:number[])=>({id:'2544',name:'LeBron James',team:'LAL',position:'SF',games:history(values),lines:{points:9.5,rebounds:4.5,assists:5.5,threes:1.5}} as Player);
const catalog=(p:Player)=>({...p,catalogStats:summarizeCatalogPlayer(p,{...defaultCatalogOptions,market:'all'})});
test('Streaks include the full eligible history and stop at a tie or missing measurement',()=>{
 const p=person([...Array(12).fill(12),9.5,14]);
 assert.deepEqual(summarizeCatalogPlayer(p).points?.streak,{count:12,side:'over'});
 assert.equal(summarizeCatalogPlayer(person([9.5,12,12])).points?.streak,null);
 assert.deepEqual(summarizeCatalogPlayer(person([4,5,6,10])).points?.streak,{count:3,side:'under'});
 const missing=person([12,13,14]);missing.games[1].points=null as unknown as number;
 assert.deepEqual(summarizeCatalogPlayer(missing).points?.streak,{count:1,side:'over'});
 const rows=homeStreaks([catalog(p)]);assert.equal(rows[0].count,12);assert.equal(homeStreaks([catalog(p)],'under')[0].count,14);assert.equal(rows.filter(row=>row.player.id===p.id).length,1);
});
test('Baseline changes require complete recent and season samples; keep one strongest market per person',()=>{
 const p=catalog(person([...Array(5).fill(20),...Array(15).fill(4)]));
 const rows=homeBaselineChanges([p],5,'up');assert.equal(rows.length,1);assert.equal(rows[0].market,'points');assert.equal(rows[0].recent.average,20);assert.equal(rows[0].season.average,8);assert.equal(rows[0].delta,1.5);
 assert.equal(homeBaselineChanges([catalog(person([20,20]))],5,'up').length,0);
 assert.equal(homeBaselineChanges([catalog(person(Array(10).fill(0)))],5,'down').length,0);
 assert.equal(homeBaselineChanges([p],5,'down').length,0);
});
test('Matchups use future fixtures and measured position defense, fall back to team totals and reject thin ranks',()=>{
 const p=catalog(person([...Array(10).fill(12),4])),now=Date.parse('2026-12-28T12:00:00Z');
 const game={id:'0022600001',home:'LAL',away:'BOS',competition:'regular',status:1,startsAt:'2026-12-29T00:00:00Z'} as CalendarGame;
 const rank={metric:'points' as const,rank:29,teams:30,games:15,average:120},total={teams:{BOS:[rank]}},positions={positions:{forward:{BOS:[{...rank,rank:28,average:40}]}}};
 assert.equal(defenseContext(p,'BOS','points',total,positions)?.group,'forward');
 assert.equal(defenseContext(p,'BOS','points',total,null)?.group,null);
 assert.equal(homeMatchups([p],[game],now,total,positions)[0].rank.average,40);
 assert.equal(homeMatchups([p],[{...game,status:3}],now,total,positions).length,0);
 assert.equal(homeMatchups([p],[game],Date.parse('2026-12-30'),total,positions).length,0);
 assert.equal(defenseContext(p,'BOS','points',{teams:{BOS:[{...rank,games:2}]}},null),null);
 assert.equal(defenseContext(p,'BOS','points',{teams:{BOS:[{...rank,teams:9}]}},null),null);
 assert.equal(homeMatchups([p],[game],now,{teams:{BOS:[{...rank,rank:1}]}},null).length,0);
});
