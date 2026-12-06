import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeLiveCalendar} from '../lib/live-calendar-bridge';
import {linkLiveCalendar,liveGameSchema,type LiveGame} from '../lib/live-scores';
import {calendarWithLive} from '../lib/calendar-live';
import type {Calendar} from '../lib/nba-snapshot';
const now=Date.parse('2026-12-06T04:00:00Z');
const game:LiveGame={id:'401909453',nbaId:null,startsAt:'2026-12-06T03:00:00Z',home:'POR',away:'MEM',homeName:'Portland Trail Blazers',awayName:'Memphis Grizzlies',homeScore:64,awayScore:76,period:4,clock:'10:16',state:'live',detail:'C4 · 10:16'};
test('unimported live events retain a working provider route and enter the same calendar without invented NBA IDs',()=>{
 const linked=linkLiveCalendar([game],null)[0];assert.equal(linked.nbaId,'espn-401909453');assert.ok(liveGameSchema.safeParse(linked).success);
 const calendar=bridgeLiveCalendar(null,[game],now)!;assert.equal(calendar.games.length,1);assert.equal(calendar.games[0].id,linked.nbaId);assert.equal(calendar.games[0].date,'2026-12-05');assert.equal(calendar.games[0].status,2);assert.equal(calendar.games[0].homeScore,64);
 assert.equal(linkLiveCalendar([game],calendar)[0].nbaId,linked.nbaId);assert.equal(bridgeLiveCalendar(calendar,[game],now)!.games.length,1);
 const updated=calendarWithLive(null,{provider:'ESPN',status:'ready',fetchedAt:new Date(now).toISOString(),checkedAt:new Date(now).toISOString(),games:[linked]},now);
 assert.equal(updated[0].id,linked.nbaId);assert.equal(updated[0].live?.detail,'C4 · 10:16');
});
test('exact imported games retain their NBA route, other dates stay separate, and expired events are not added',()=>{
 const initial=bridgeLiveCalendar(null,[game],now)!;
 const imported={...initial,games:[{...initial.games[0],id:'0022600999'}]} as Calendar;
 assert.equal(bridgeLiveCalendar(imported,[game],now)!.games.length,1);assert.equal(linkLiveCalendar([game],imported)[0].nbaId,'0022600999');
 const other={...imported,games:[{...imported.games[0],date:'2026-10-29'}]};assert.equal(bridgeLiveCalendar(other,[game],now)!.games.length,2);assert.equal(other.games.length,1);
 assert.equal(bridgeLiveCalendar(null,[game],now+49*3600000),null);
 const final=bridgeLiveCalendar(initial,[{...game,state:'final',detail:'Final',homeScore:102,awayScore:110}],now)!;assert.equal(final.games[0].status,3);assert.equal(final.games.length,1);assert.equal(final.games[0].awayScore,110);
});
