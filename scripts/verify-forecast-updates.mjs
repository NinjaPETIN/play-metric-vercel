import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
const Axe=process.env.AXE_MODULE?(await import(pathToFileURL(process.env.AXE_MODULE).href)).default:null;
import assert from 'node:assert/strict';
import {workspaceArchitectureFixture} from './workspace-architecture-fixture.mjs';
import {mockBrowserData} from './browser-fixtures.mjs';
import {forecastFixture} from '../tests/fixtures/match-forecast.ts';
import {buildForecast,forecastOutcome} from '../lib/match-forecast.ts';
const s=forecastFixture(),forecast={...buildForecast(s.calendar,s.match,s.players,s.calendar.fetchedAt,[],s.now),capturedAt:new Date(s.now).toISOString()},html=await workspaceArchitectureFixture('forecast',{match:s.match}),browser=await chromium.launch();
delete forecast.players[0].metrics.threeAttempts;
try{const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();await mockBrowserData(page);let data={forecast,outcome:forecastOutcome(forecast,s.match,s.players),quality:'ready',recording:'recorded',history:{recorded:0,settled:0,mae:null,rows:[]}},requests=0;
 await page.route('**/api/nba/forecast/**',r=>{requests++;return r.fulfill({json:data});});await page.route('http://statlane.test/__updates',r=>r.fulfill({contentType:'text/html',body:html}));await page.clock.install();await page.goto('http://statlane.test/__updates');await page.getByRole('heading',{name:'Jugadores a seguir',exact:true}).waitFor();
 data={...data,forecast:{...forecast,generatedAt:new Date(s.now+60000).toISOString()}};await page.clock.runFor(60000);await page.waitForFunction(()=>true);assert.equal(await page.getByText('Hay una actualización disponible',{exact:true}).count(),0);
 data={...data,outcome:forecastOutcome(forecast,{...s.match,status:3,awayScore:104,homeScore:110},s.players)};data.outcome.players[0].void=true;
 await page.clock.runFor(60000);await page.getByText('Hay una actualización disponible',{exact:true}).waitFor();assert.ok(requests>=3);assert.equal(await page.locator('[data-result]').count(),0);
 await page.getByText('Revisar cambios',{exact:true}).click();await page.getByRole('button',{name:'Aplicar actualización',exact:true}).click();await page.locator('[data-result="void"]').waitFor();assert.equal(await page.locator('[data-result="pending"]').count(),3);assert.equal(await page.locator('[data-result="complete"]').count(),2);assert.equal(await page.getByText('Hay una actualización disponible',{exact:true}).count(),0);assert.equal(await page.locator(':focus').evaluate(e=>e.tagName),'SUMMARY');
 await page.getByRole('button',{name:'Triples intentados',exact:true}).click();const duel=page.getByRole('region',{name:'Duelo de jugadores'});assert.equal(await duel.locator('meter').count(),1);await duel.getByText('Sin estimación',{exact:true}).waitFor();if(Axe)for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);const audit=await new Axe({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();assert.deepEqual(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);}await page.screenshot({path:'.test-results/match-forecast/final-comparison-390.png',fullPage:true});console.log('PASS timestamp-only refresh, review before applying final results, missing planillas, DNP and focus restoration');
}finally{await browser.close();}
