import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildNotebook,notebookAnalysis,notebookDay,settleNotebook,type NotebookPick} from '../lib/notebook';
import {markets,type Market} from '../lib/analytics';
import type {Player} from '../lib/data';
import type {CalendarGame} from '../lib/calendar-live';
import type {DefenseRank} from '../lib/team-defense';
const now=Date.parse('2026-12-29T15:00:00Z');
const game:CalendarGame={id:'0022600001',date:'2026-12-29',startsAt:'2026-12-30T00:00:00Z',home:'LAL',away:'BOS',homeId:1,awayId:2,homeName:'Lakers',awayName:'Celtics',status:1,statusText:'',homeScore:null,awayScore:null,competition:'regular'};
const player:Player={id:'2544',name:'LeBron James',team:'LAL',currentTeam:'LAL',position:'F',color:'#fff',base:[0,0,0,0],lines:Object.fromEntries(Object.keys(markets).map(m=>[m,m==='points'?25.5:4.5])) as Record<Market,number>,games:Array.from({length:30},(_,i)=>({gameId:String(226000020+i).padStart(10,'0'),date:new Date(now-(i+1)*86400000).toISOString().slice(0,10),team:'LAL',opponent:'BOS',home:i%2===0,played:true,minutes:32,points:30+i%4,rebounds:8,assists:7,threes:2}))};
const input={players:[player],games:[game],now,sourceAt:new Date(now-3600000).toISOString(),season:2026};
const pick=()=>buildNotebook(input).find(p=>p.market==='points')!;
test('notebook estimates use only pregame evidence, preserve inputs, exact links and honest historical counts',()=>{
 const original=structuredClone(input),p=pick();assert.ok(p);assert.equal(p.n,10);assert.equal(p.hits,10);assert.equal(p.side,'over');assert.equal(p.line,25.5);assert.equal(p.minutes,32);assert.ok(p.projection>30&&p.projection<34);assert.ok(p.range[0]<p.projection&&p.range[1]>p.projection);assert.equal(p.recent.length,10);assert.ok(p.recent[0].date<p.recent[9].date);assert.equal(p.defense,null);assert.match(p.notes[1],/Sin cobertura/);assert.match(p.caution,/no disponible/);assert.deepEqual(input,original);
 const leaked={...player,games:[{...player.games[0],gameId:game.id,date:game.date,points:1000},...player.games]};assert.equal(buildNotebook({...input,players:[leaked]}).find(row=>row.market==='points')!.projection,p.projection);
 const url=new URL(notebookAnalysis(p),'https://test');for(const [key,value]of Object.entries({players:'2544',last:'10',line:'25.5',side:'over',stat:'points',season:'2026'}))assert.equal(url.searchParams.get(key),value);
 assert.equal(url.searchParams.get('from'),p.recent[0].date);assert.equal(url.searchParams.get('to'),p.recent.at(-1)!.date);
 assert.equal(notebookDay('2026-12-30T01:00:00Z'),'2026-12-29');
});
test('no picks for insufficient, inactive, invalid, injured-out or started games',()=>{
 assert.equal(buildNotebook({...input,players:[{...player,games:player.games.slice(0,7)}]}).length,0);
 assert.equal(buildNotebook({...input,players:[{...player,games:player.games.map(g=>({...g,minutes:8}))}]}).length,0);
 assert.equal(buildNotebook({...input,players:[{...player,currentTeam:'DEN'}]}).length,0);
 assert.equal(buildNotebook({...input,players:[{...player,games:player.games.map(g=>({...g,date:'2026-01-01'}))}]}).length,0);
 assert.equal(buildNotebook({...input,games:[{...game,status:2}]}).length,0);
 assert.equal(buildNotebook({...input,now:Date.parse(game.startsAt!)+1}).length,0);
 assert.equal(buildNotebook({...input,injuries:[{playerId:'2544',name:player.name,team:'LAL',status:'Fuera',reason:'Tobillo',reportedAt:new Date(now).toISOString(),returnDate:null,note:''}]}).length,0);
 assert.ok(!buildNotebook({...input,players:[{...player,games:player.games.map(g=>({...g,points:NaN}))}]}).some(p=>p.market==='points'));
});
test('defensive adjustment is bounded and remains neutral without sufficient league coverage',()=>{
 const defense:Record<string,DefenseRank[]>=Object.fromEntries(Array.from({length:10},(_,i)=>[i?'T'+i:'BOS',[{metric:'points',rank:i+1,teams:10,games:20,average:i?100:200}]]));
 const base=pick(),adjusted=buildNotebook({...input,defense}).find(p=>p.market==='points')!;
 assert.ok(adjusted.projection<=Math.round(base.projection*1.06*10)/10+.1);assert.ok(adjusted.projection>base.projection);assert.equal(adjusted.defense?.average,200);
 assert.equal(buildNotebook({...input,defense:{BOS:defense.BOS}}).find(p=>p.market==='points')!.projection,base.projection);
});
test('settlement needs the exact final and exact player-team record; missing box is pending and a push stays neutral',()=>{
 const p=pick();assert.equal(settleNotebook(p,[player],[game]).status,'scheduled');assert.equal(settleNotebook(p,[player],[{...game,status:2}]).status,'live');assert.equal(settleNotebook(p,[player],[{...game,status:3}]).status,'awaiting');
 const final={...game,status:3 as const},record={...player.games[0],gameId:game.id,date:game.date,points:30},played={...player,games:[record,...player.games]};
 assert.deepEqual(settleNotebook(p,[played],[final]),{status:'won',value:30});
 assert.deepEqual(settleNotebook(p,[{...played,games:[{...record,team:undefined,opponent:'BOS'}]}],[final]),{status:'won',value:30});
 assert.equal(settleNotebook(p,[{...played,games:[{...record,team:undefined,opponent:'DEN'}]}],[final]).status,'awaiting');
 assert.equal(settleNotebook({...p,side:'under'},[played],[final]).status,'lost');
 assert.equal(settleNotebook({...p,line:30},[played],[final]).status,'push');
 assert.equal(settleNotebook(p,[{...played,games:[{...record,team:'BOS'}]}],[final]).status,'awaiting');
 assert.equal(settleNotebook(p,[{...played,games:[{...record,played:false,minutes:0}]}],[final]).status,'void');
 assert.equal(settleNotebook(p,[played],[]).status,'awaiting');
 assert.equal(settleNotebook(p,[played],[],[{id:game.id,date:game.date,home:'LAL',away:'BOS',homeScore:100,awayScore:90}]).status,'won');
 const changed={...p,game:{...p.game,home:'DEN'}} as NotebookPick;assert.equal(settleNotebook(changed,[played],[final]).status,'awaiting');
});
