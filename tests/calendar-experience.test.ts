import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarDates,calendarDayOffset,calendarGameDay,calendarConnection,readCalendarView,scheduleSection} from '../lib/calendar-experience';
import type {CalendarGame} from '../lib/calendar-live';
test('date rail counts Argentina days and navigates month/year boundaries without mixing UTC dates',()=>{
 const games=[{date:'2026-12-31',startsAt:'2027-01-01T01:00:00Z'},{date:'2027-01-01',startsAt:'2027-01-01T21:00:00Z'}] as CalendarGame[];
 assert.equal(calendarGameDay(games[0]),'2026-12-31');const dates=calendarDates('2026-12-31',games);assert.equal(dates.length,7);assert.equal(dates[3].count,1);assert.equal(dates[4].day,'2027-01-01');assert.equal(dates[4].count,1);assert.equal(calendarDayOffset('2027-01-01','2026-12-31'),1);assert.deepEqual(calendarDates('2026-02-30',games),[]);
});
test('a stale scoreboard never joins the verified live group, while final results stay final',()=>{
 const g={status:2,live:{state:'live',stale:false}} as CalendarGame;
 assert.equal(scheduleSection(g),'live');assert.equal(scheduleSection({...g,live:{...g.live!,stale:true}}),'stale');assert.equal(scheduleSection({...g,live:undefined}),'stale');assert.equal(scheduleSection({...g,status:3}),'final');assert.equal(scheduleSection({...g,status:1}),'scheduled');
 const now=Date.parse('2026-12-31T22:00:00Z'),fresh=new Date(now-5000).toISOString();assert.equal(calendarConnection(fresh,'ready',false,now).state,'ready');assert.equal(calendarConnection(fresh,'ready',true,now).state,'reconnecting');assert.equal(calendarConnection(new Date(now-100000).toISOString(),'ready',false,now).state,'stale');assert.equal(calendarConnection('invalid','ready',false,now).at,null);
});
test('calendar continuity is bounded, expires, preserves exact filters and rejects invalid calendar dates',()=>{
 const now=Date.parse('2026-12-31T22:00:00Z'),entry={mode:'today',competition:'regular',query:'BOS',day:'2026-12-30',selected:'0022600001',scroll:900,anchor:'0022600001',offset:140,at:now};
 assert.deepEqual(readCalendarView(JSON.stringify(entry),now),entry);
 for(const change of [{day:'2026-02-30'},{day:'2024-01-01'},{mode:'unknown'},{competition:'nfl'},{at:now-86400001},{at:now+120000}])assert.equal(readCalendarView(JSON.stringify({...entry,...change}),now),null);
 const bounded=readCalendarView(JSON.stringify({...entry,selected:'bad selector',anchor:'script',query:'x'.repeat(900),scroll:Infinity,offset:-2e6}),now)!;assert.equal(bounded.selected,null);assert.equal(bounded.anchor,null);assert.equal(bounded.query.length,80);assert.equal(bounded.scroll,0);assert.equal(bounded.offset,-1e6);
});
