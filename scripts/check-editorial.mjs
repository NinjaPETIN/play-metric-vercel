import {verifyReorganization} from './verify-reorganization.mjs';
import {verifyVisualRegressions} from './verify-visual-regressions.mjs';
import {verifyUxPolish} from './verify-ux-polish.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {createClient} from '@libsql/client';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {defaultCommercial} from '../lib/commercial-settings.ts';
import {calendar,game,box} from './browser-fixtures.mjs';
import {editorialPlayers,editorialResults,verifyEditorial} from './verify-editorial.mjs';
import {snapshotKey} from '../lib/competitions.ts';

const directory=await mkdtemp(join(tmpdir(),'statlane-editorial-')),dbPath=join(directory,'qa.db'),db=createClient({url:'file:'+dbPath}),prefix=snapshotKey(2026,'regular')+':qa:';
await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');
for(const [key,payload] of [[snapshotKey(2026,'regular'),{prefix,season:2026,source:'nba_api',fetchedAt:new Date().toISOString(),teamGames:editorialResults}],...editorialPlayers.map(p=>[prefix+p.id,{id:Number(p.id),name:p.name,team:p.team,games:p.games}]),['sl:commercial:v1',{...defaultCommercial,holiday:'on'}],['nba_calendar',calendar],['pm:live:espn:v1',{games:[game],fetchedAt:new Date().toISOString(),checkedAt:'2100-01-01T00:00:00Z',failed:false}],['pm:box:v1:'+game.id,{data:box,fetchedAt:new Date().toISOString(),checkedAt:'2100-01-01T00:00:00Z',failed:false}]])await db.execute({sql:'insert into provider_cache values(?,?,?)',args:[key,JSON.stringify(payload),'2100-01-01T00:00:00Z']});db.close();
const reservation=createServer();reservation.listen(0,'localhost');await once(reservation,'listening');const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const origin='http://localhost:'+port,output=resolve('.test-results/editorial');await mkdir(output,{recursive:true});
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','localhost','--port',String(port)],{env:{...process.env,TURSO_DATABASE_URL:'file:'+dbPath,TURSO_AUTH_TOKEN:'',NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:''},stdio:['ignore','pipe','pipe']});let logs='',browser;
for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-8000));
try{
 for(let i=0;i<120;i++){try{if((await fetch(origin+'/robots.txt')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const publicRadar=await fetch(origin+'/api/research/radar?last=5');assert.equal(publicRadar.status,200);const radar=await publicRadar.json();assert.equal(radar.players.length,3);assert.ok(radar.players.every(p=>p.games.length===0&&p.catalogStats.points.n===5));
 const combined=await (await fetch(origin+'/api/research/radar?last=30&market=pra')).json();assert.ok(combined.players.every(p=>p.games.length===0&&p.catalogStats.pra.n===20));assert.equal((await fetch(origin+'/api/research/radar?market=invalid')).status,400);
 const names=await (await fetch(origin+'/api/research/directory')).json();assert.deepEqual(Object.keys(names.players[0]).sort(),['id','name']);
 const before=await fetch(origin+'/api/research/blind?player=2544');assert.equal(before.status,200);const blind=await before.json();assert.ok(blind.case);assert.ok(blind.games.every(g=>g.date<blind.case.date));assert.equal(blind.reading,null);assert.equal(Object.hasOwn(blind.case,'points'),false);assert.equal(Object.hasOwn(blind.case,'homeScore'),false);
 assert.equal((await fetch(origin+'/api/research/blind?player=201939')).status,401);
 for(const endpoint of ['blind','mesa']){assert.equal((await fetch(origin+'/api/research/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json','Origin':origin},body:'{}'})).status,401);}
 assert.equal((await fetch(origin+'/api/research/mesa?id=b2b12840-b763-4af7-b2b3-1dc5ea043916')).status,401);
 console.log('PASS research HTTP real SQLite: bounded public summaries, metadata-only directory, strict prior history, hidden outcome, guest authorization before writes and private desk isolation');
 browser=await chromium.launch();
 const widths=process.env.EDITORIAL_WIDTHS?process.env.EDITORIAL_WIDTHS.split(',').map(Number):[1440,1024,768,390,320];
 for(const width of widths){const context=await browser.newContext({viewport:{width,height:1000},isMobile:width<=760,hasTouch:width<=760}),page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));try{await verifyEditorial({page,width,origin,output});await verifyUxPolish({page,width,origin,output});await verifyReorganization({page,width,origin,output});await verifyVisualRegressions({page,width,origin,output});assert.deepEqual(errors,[]);}catch(error){await page.screenshot({path:join(output,'failure-'+width+'.png'),fullPage:true}).catch(()=>{});console.log('BROWSER ERRORS',errors);console.log('SERVER',logs);throw error;}finally{await context.close();}}
}finally{await browser?.close();server.kill();await once(server,'exit').catch(()=>{});const target=resolve(directory);assert.equal(dirname(target),resolve(tmpdir()));assert.ok(basename(target).startsWith('statlane-editorial-'));await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:50});}
