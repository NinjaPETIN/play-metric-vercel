import assert from 'node:assert/strict';
import {join} from 'node:path';
import {workspaceArchitectureFixture} from './workspace-architecture-fixture.mjs';
import {mockBrowserData,calendar,game,box} from './browser-fixtures.mjs';

let fixture;
export async function verifyCalendarLoading({page:parent,width,output}){
 fixture??=workspaceArchitectureFixture('jornada');
 const context=await parent.context().browser().newContext({viewport:{width,height:960}}),page=await context.newPage();
 let release;const pending=new Promise(resolve=>{release=resolve;});
 const now=new Date(),day=now.toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}),at=now.toISOString();
 const liveGame={...game,id:'401900900',nbaId:'espn-401900900',startsAt:day+'T18:00:00Z',state:'live',period:2,clock:'6:20',detail:'C2 · 6:20'};
 let failed=false,feedReady=false;
 try{
  await mockBrowserData(page);
  await page.route('**/api/nba/calendar',r=>r.fulfill({json:{...calendar,games:[],fetchedAt:at}}));
  await page.route('**/api/nba/live',async r=>{await pending;await r.fulfill(failed?{status:503,json:{error:'Unavailable'}}:{json:feedReady?{provider:'ESPN',status:'ready',fetchedAt:at,checkedAt:at,games:[liveGame]}:{provider:'ESPN',status:'pending',fetchedAt:null,checkedAt:null,games:[]}});});
  await page.route('**/api/nba/live/*',r=>r.fulfill({json:{provider:'ESPN',status:'ready',fetchedAt:at,data:{...box,game:liveGame}}}));
  await page.route('http://statlane.test/__calendar-loading',async r=>r.fulfill({contentType:'text/html',body:await fixture}));
  const imported=page.waitForResponse(r=>r.url().endsWith('/api/nba/calendar'));
  await page.goto('http://statlane.test/__calendar-loading');await imported;
  await page.getByRole('status',{name:'Cargando partidos',exact:true}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Sin partidos en esta selección'}).count(),0,'An empty import cannot announce an empty day before the live read settles');
  assert.match(await page.locator('.calendar-context-bar').innerText(),/Consultando partidos/i);
  assert.equal(await page.locator('.calendar-board').getAttribute('aria-busy'),'true');
  await page.screenshot({path:join(output,'calendar-pending-'+width+'.png'),fullPage:true});
  release();await page.waitForResponse(r=>r.url().endsWith('/api/nba/live'));await page.getByRole('status',{name:'Cargando partidos',exact:true}).waitFor();assert.equal(await page.getByRole('heading',{name:'Sin partidos en esta selección'}).count(),0,'A pending server refresh is still loading');feedReady=true;await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.locator('.calendar-match-card').waitFor();
  assert.equal(await page.locator('.calendar-board').getAttribute('aria-busy'),'false');
  assert.equal(await page.getByRole('status',{name:'Cargando partidos',exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.getByLabel('Elegir fecha del calendario').fill(day.slice(0,8)+(Number(day.slice(-2))===1?'15':'01'));
  await page.getByRole('heading',{name:'Sin partidos en esta selección'}).waitFor();
  failed=true;await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await page.getByRole('heading',{name:'No pudimos confirmar la jornada'}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Sin partidos en esta selección'}).count(),0,'A failed provider read must not be presented as confirmation of no games');
  await page.getByRole('button',{name:'Volver a consultar',exact:true}).waitFor();
  failed=false;await page.getByRole('button',{name:'Volver a consultar',exact:true}).click();
  await page.getByRole('heading',{name:'Sin partidos en esta selección'}).waitFor();
  await page.getByRole('button',{name:'Ver partidos de hoy',exact:true}).click();
  await page.locator('.calendar-match-card').waitFor();
  console.log('PASS calendar delayed live read, genuine empty date, provider failure and narrow bounds',width);
 }finally{release();await context.close();}
}

