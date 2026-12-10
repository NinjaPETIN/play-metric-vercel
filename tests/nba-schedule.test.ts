import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSchedule,recoveryDays,refreshSchedule} from '../collector/nba_schedule.mjs';
import {calendarSchema} from '../lib/nba-snapshot';
const fixture=()=>({leagueSchedule:{seasonYear:'2026-27',gameDates:[{games:[{gameId:'0022601205',gameCode:'20261206/PHXHOU',gameStatus:3,gameStatusText:'Final',gameDateTimeUTC:'2026-12-06T20:30:00Z',homeTeam:{teamId:1610612745,teamTricode:'HOU',teamCity:'Houston',teamName:'Rockets',score:121},awayTeam:{teamId:1610612756,teamTricode:'PHX',teamCity:'Phoenix',teamName:'Suns',score:110}}]}]}});
test('updated official fixtures use NBA IDs, retain history and exclude transient ESPN IDs',()=>{
 const old=normalizeSchedule(fixture(),2026,null);const prior={...old.games[0],id:'0022600001',date:'2026-10-21'};
 const result=normalizeSchedule(fixture(),2026,{games:[prior,{...prior,id:'espn-401937104'}]});
 assert.equal(result.games.length,2);assert.equal(result.games[1].id,'0022601205');assert.equal(result.games[1].homeScore,121);assert.ok(calendarSchema.safeParse(result).success);
});
test('schedule rejects wrong season, invalid dates, duplicate IDs and conflicting fixture identities',()=>{
 const old=normalizeSchedule(fixture(),2026,null);
 for(const change of [(f:ReturnType<typeof fixture>)=>f.leagueSchedule.seasonYear='2025-26',(f:ReturnType<typeof fixture>)=>f.leagueSchedule.gameDates[0].games[0].gameCode='20260230/PHXHOU',(f:ReturnType<typeof fixture>)=>f.leagueSchedule.gameDates[0].games.push(f.leagueSchedule.gameDates[0].games[0]),(f:ReturnType<typeof fixture>)=>f.leagueSchedule.gameDates[0].games[0].homeTeam.teamTricode='BOS']){const f=fixture();change(f);assert.throws(()=>normalizeSchedule(f,2026,old));}
});
test('recovery covers the last imported game across UTC midnight and remains bounded',()=>{
 const now=new Date('2026-12-10T01:30:00Z');assert.equal(recoveryDays('2026-12-03',now),8);assert.equal(recoveryDays('2026-10-01',now),14);assert.equal(recoveryDays(undefined,now),5);assert.equal(recoveryDays('2026-12-20',now),5);
});
test('calendar refresh falls back to the other official source and fails closed when both fail',async()=>{
 let calls=0;const result=await refreshSchedule({season:2026,games:[]},async()=>{if(++calls===1)throw Error('Blocked');return fixture();});assert.equal(calls,2);assert.equal(result.games.length,1);
 await assert.rejects(refreshSchedule({season:2026,games:[]},async()=>fixture().leagueSchedule),/No se pudo actualizar/);
});
