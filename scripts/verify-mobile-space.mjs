import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {workspaceArchitectureFixture} from './workspace-architecture-fixture.mjs';
import {mockBrowserData,game} from './browser-fixtures.mjs';
const html=await workspaceArchitectureFixture('chrome'),browser=await chromium.launch();
try{for(const width of [390,320,1440]){const page=await browser.newPage({viewport:{width,height:900}});try{
 await mockBrowserData(page);await page.route('**/api/nba/live',r=>r.fulfill({json:{provider:'ESPN',status:'ready',fetchedAt:new Date().toISOString(),checkedAt:new Date().toISOString(),games:[{...game,state:'live',detail:'C4 · 4:00'}]}}));
 await page.route('http://statlane.test/__chrome',r=>r.fulfill({contentType:'text/html',body:html}));await page.goto('http://statlane.test/__chrome');
 const dock=page.getByRole('navigation',{name:'Partidos de la jornada'});await dock.waitFor();await page.evaluate(()=>document.body.dataset.design='studio');
 if(width<760){assert.equal(await page.locator('.live-notice-wrap').count(),0);const toggle=dock.getByRole('button',{name:/Mostrar partidos/});await toggle.waitFor();assert.ok((await toggle.boundingBox()).width>=width-2);const label=dock.locator('.dock-compact-label');assert.ok(await label.evaluate(e=>e.clientWidth>=e.scrollWidth));assert.equal(Math.round((await dock.boundingBox()).height),44);await toggle.click();assert.ok((await dock.boundingBox()).height<=180);await page.reload();await dock.getByRole('button',{name:/Ocultar partidos/}).waitFor();await dock.getByRole('button',{name:/Ocultar partidos/}).click();
 await page.getByRole('textbox',{name:'Buscar en la prueba'}).focus();await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:450});visualViewport.dispatchEvent(new Event('resize'));});await page.waitForFunction(()=>document.documentElement.dataset.keyboardOpen==='true');assert.equal(await dock.isVisible(),false);
 await page.evaluate(()=>{document.activeElement.blur();Object.defineProperty(visualViewport,'height',{configurable:true,value:900});visualViewport.dispatchEvent(new Event('resize'));});await dock.waitFor();assert.equal(Math.round((await dock.boundingBox()).height),44);
 }else assert.equal(await dock.getByRole('button',{name:/Ocultar partidos/}).getAttribute('aria-expanded'),'true');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS compact live dock, persisted expansion, keyboard space and overflow',width);
 }finally{await page.close();}}}finally{await browser.close();}
