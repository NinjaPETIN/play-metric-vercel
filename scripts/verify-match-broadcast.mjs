// Real production server, isolated database and synthetic match feed. Never touches production.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {createClient} from '@libsql/client';
import {chromium} from 'playwright';
import {game,box,calendar,mockBrowserData} from './browser-fixtures.mjs';
import {verifyBoxscore} from './verify-boxscore.mjs';
import {verifyLiveCourt} from './verify-live-court.mjs';
const directory=await mkdtemp(join(tmpdir(),'statlane-match-broadcast-')),dbPath=join(directory,'qa.db'),db=createClient({url:'file:'+dbPath}),at=new Date().toISOString();
await db.execute('CREATE TABLE provider_cache(key TEXT PRIMARY KEY,payload TEXT NOT NULL,expires_at TEXT NOT NULL)');
for(const [key,payload] of [['nba_calendar',calendar],['pm:live:espn:v1',{games:[game],fetchedAt:at,checkedAt:at,failed:false}],['pm:box:v1:'+game.id,{data:box,fetchedAt:at,checkedAt:at,failed:false}]])await db.execute({sql:'INSERT INTO provider_cache VALUES(?,?,?)',args:[key,JSON.stringify(payload),'2100-01-01T00:00:00Z']});db.close();
const reservation=createServer();reservation.listen(0,'localhost');await once(reservation,'listening');const port=reservation.address().port;await new Promise(r=>reservation.close(r));const origin='http://localhost:'+port,output=resolve('.test-results/match-broadcast');await mkdir(output,{recursive:true});
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','localhost','--port',String(port)],{stdio:['ignore','pipe','pipe'],env:{...process.env,APP_URL:origin,TURSO_DATABASE_URL:'file:'+dbPath,TURSO_AUTH_TOKEN:'',NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:''}});let logs='';for(const stream of [server.stdout,server.stderr])stream.on('data',c=>logs=(logs+c).slice(-2000));let browser;
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin+'/robots.txt')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}assert.ok(ready,logs);browser=await chromium.launch();
 for(const width of [320,390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await mockBrowserData(page);
  let current=structuredClone(box);current.game={...current.game,state:'live',clock:'6:47',period:3,detail:'C3 · 6:47'};
  current.teams=current.teams.map((t,index)=>({...t,players:Array.from({length:5},(_,i)=>({...t.players[0],id:String(100+index*10+i),name:t.code+' Player '+(i+1),onCourt:true,points:i===0?t.score:0}))}));
  await page.route('**/api/nba/live/'+game.nbaId,r=>r.fulfill({json:{provider:'ESPN',status:'ready',fetchedAt:new Date().toISOString(),data:current}}));
  await page.goto(origin+'/partidos/'+game.nbaId+'?matchTab=live');const center=page.locator('.match-live-center');await center.getByRole('heading',{name:'En cancha',exact:true}).waitFor();
  assert.equal(await center.locator('.match-on-court li').count(),10);assert.equal(await center.locator('.live-box-teams').count(),0,'Full boxscore belongs to Statistics');assert.equal(await center.locator('svg[data-current-play]').count(),1);
  if(width>1000){const left=await center.locator('.live-game-timeline').boundingBox(),right=await center.locator('.live-game-main').boundingBox();assert.ok(right.x>=left.x+left.width,'Desktop statistics alongside court');}
  else{const left=await center.locator('.live-game-timeline').boundingBox(),right=await center.locator('.live-game-main').boundingBox();assert.ok(right.y>=left.y+left.height,'Mobile columns stack');}
  const play=center.locator('.recent-play-replay').first();await play.click();assert.equal(await play.getAttribute('aria-pressed'),'true');await center.getByRole('button',{name:'Volver al directo',exact:true}).click();
  for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'No overflow '+width+' '+theme);await center.screenshot({path:join(output,`summary-${theme}-${width}.png`)});}
  await center.getByRole('button',{name:'Ver planilla completa →',exact:true}).click();await center.locator('.live-box-teams').waitFor();assert.equal(await center.locator('.live-box-team').count(),2);
  current={...current,game:{...current.game,state:'final',period:4,clock:'0.0',detail:'Final'}};await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForFunction(()=>document.querySelector('.match-live-center')?.dataset.state==='final');await center.getByRole('button',{name:'Jugadas',exact:true}).click();await center.locator('.live-play-feed').waitFor();assert.equal(await center.locator('.live-play-feed details[open]').count(),1,'Final game opens latest quarter');
  await verifyBoxscore({page,width,origin,output});await verifyLiveCourt({page,width,origin,output});
  assert.deepEqual(errors,[]);await page.close();console.log('PASS match broadcast',width,'live quintets, side-by-side/stacked layout, replay, complete stats, final plays, both themes');
 }
}finally{await browser?.close();server.kill();await once(server,'exit').catch(()=>{});if(dirname(resolve(directory)).toLowerCase()!==resolve(tmpdir()).toLowerCase()||!basename(directory).startsWith('statlane-match-broadcast-'))throw Error('Unsafe temporary directory');await rm(directory,{recursive:true,force:true});}
