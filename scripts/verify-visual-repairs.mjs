import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,game,box} from './browser-fixtures.mjs';

export async function verifyVisualRepairs({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 const live={...game,state:'live',clock:'2:18',detail:'C4 · 2:18'};
 await page.route('**/api/nba/live',r=>r.fulfill({json:{status:'ready',provider:'ESPN',fetchedAt:new Date().toISOString(),checkedAt:new Date().toISOString(),games:[live]}}));
 await page.route('**/api/nba/live/'+game.nbaId,r=>r.fulfill({json:{status:'ready',provider:'ESPN',fetchedAt:new Date().toISOString(),checkedAt:new Date().toISOString(),data:{...box,game:live}}}));
 await page.goto(origin+'/?snapshot=1');await page.evaluate(()=>sessionStorage.removeItem('statlane:live-notices:v1'));
 await page.goto(origin+'/?view=markets&snapshot=1');await page.locator('.bosque-research').waitFor();
 const logos=page.locator('.bosque-workbench .team-logo img');await logos.first().waitFor();
 assert.ok(await logos.evaluateAll(es=>es.every(e=>new URL(e.src).origin===location.origin)),'Team marks stay on the allowed origin');
 await page.waitForFunction(()=>[...document.querySelectorAll('.bosque-workbench .team-logo img')].every(e=>e.complete&&e.naturalWidth>0));
 const notice=page.locator('.live-notice-wrap');if(width>=761)await notice.waitFor();else{assert.equal(await notice.count(),0,'Mobile uses the compact scoreboard instead of a duplicate live notice');const toggle=page.locator('.dock-toggle');await toggle.waitFor();if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();}
 if(width<761){
  assert.ok((await page.locator('.catalog-command-bar').boundingBox()).height<=140,'Mobile filters use two compact rows');
  assert.ok((await page.locator('.catalog-command-actions').boundingBox()).height<=56);assert.ok(await page.locator('.catalog-command-actions .segmented button').evaluateAll(es=>es.every(e=>e.getBoundingClientRect().height<52&&getComputedStyle(e).whiteSpace==='nowrap')),'Sample labels stay on one line');
  const controls=await page.locator('.catalog-command-actions').evaluate(e=>[...e.children].map(c=>{const r=c.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};}));
  for(let i=1;i<controls.length;i++)assert.ok(controls[i-1].right<=controls[i].left+1,'Filter controls never overlap');
  assert.equal(await page.locator('.dock-toggle').getAttribute('aria-expanded'),'true','Mobile games open through the compact scoreboard');
  const kpi=await page.locator('.bosque-primary-numbers').boundingBox(),name=await page.locator('.bosque-name').boundingBox();assert.ok(kpi.y>=name.y+name.height,'Statistics stay below identity on mobile');
 }
 await page.waitForFunction(()=>{const app=document.querySelector('.app'),dock=document.querySelector('.live-score-dock');return parseFloat(app.style.getPropertyValue('--dock-space'))>=innerHeight-dock.getBoundingClientRect().top-1;});
 if(width>=761){await notice.getByRole('button',{name:'Cerrar aviso de partidos en vivo'}).click();await notice.waitFor({state:'hidden'});}
 await page.getByLabel('Partido para seguir',{exact:true}).selectOption(game.id);await page.locator('.dock-followed-game').waitFor();
 await page.waitForFunction(()=>{const app=document.querySelector('.app'),dock=document.querySelector('.live-score-dock'),followed=document.querySelector('.dock-followed-game');return parseFloat(app.style.getPropertyValue('--dock-space'))>=innerHeight-Math.min(dock.getBoundingClientRect().top,followed.getBoundingClientRect().top)-1;});
 await page.locator('.dock-toggle').click();await page.locator('.live-score-dock.is-collapsed').waitFor();await page.locator('.dock-toggle').click();
 for(const theme of ['dark','light']){
  if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:theme==='dark'?'Activar modo oscuro':'Activar modo claro',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:join(output,'repaired-workspace-'+theme+'-'+width+'.png')});
 }
 await page.goto(origin+'/jugadores/lebron-james?snapshot=1');await page.locator('.research-kpis').waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:join(output,'repaired-player-'+width+'.png')});
 await page.unroute('**/_next/image?**');await page.goto(origin+'/');await page.locator('[data-hero-portraits]').waitFor();await page.waitForFunction(()=>{const image=document.querySelector('[data-hero-portraits] img[data-active=true]');return image?.complete&&image.naturalWidth>0;});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)){console.log('OVERFLOW',width,await page.evaluate(()=>[...document.querySelectorAll('header *,main *')].map(e=>({c:e.className,tag:e.tagName,html:e.outerHTML.slice(0,400),x:e.getBoundingClientRect().x,r:e.getBoundingClientRect().right,w:e.getBoundingClientRect().width})).filter(e=>e.r>innerWidth+1&&e.w>0).slice(0,18)));await page.screenshot({path:join(output,'overflow-cover-'+width+'.png')});}assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:join(output,'repaired-cover-'+width+'.png')});
 console.log('PASS visual repairs',width,'same-origin logos, compact filters, identity/KPI separation, integrated notice, measured dock space, followed game, profile and themes');
}
