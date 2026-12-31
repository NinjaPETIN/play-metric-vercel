import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,game} from './browser-fixtures.mjs';
export async function verifyBoxscore({page,width,origin,output}) {
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 await page.goto(origin+'/partidos/'+game.nbaId+'?matchTab=live');
 const tables=page.locator('.live-box-unified:visible'),nav=page.getByLabel('Seguimiento del partido',{exact:true});await page.locator('.live-recent-panel:visible').waitFor();assert.equal(await tables.count(),0);await nav.getByRole('button',{name:'Estadísticas',exact:true}).click();await tables.waitFor();await page.getByLabel('Formato de estadísticas',{exact:true}).waitFor();
 const design=()=>tables.locator('.live-box-team').first().evaluate(team=>{
  const css=s=>{const c=getComputedStyle(team.querySelector(s));return [c.fontSize,c.padding,c.backgroundImage,...(/portrait|icon/.test(s)?[c.width,c.height]:[])]};
  return {header:css('.live-box-team-title'),name:css('.live-box-name'),portrait:css('.live-box-portrait'),points:css('tbody td.live-stat-points'),button:css('.sl-player-tools .icon')};
 });
 const summaryDesign=await design(),summaryNames=await tables.locator('.live-box-name').allTextContents(),summaryPoints=await tables.locator('tbody td.live-stat-points').allTextContents();
 assert.equal(await tables.locator('thead').first().getByRole('columnheader').count(),13);
 assert.equal(await tables.locator('.live-box-portrait').count(),summaryNames.length);
 await tables.locator('.live-box-name').first().click();await page.locator('dialog.match-player-sheet[open]').waitFor();await page.getByRole('button',{name:'Cerrar ficha',exact:true}).click();
 await nav.getByRole('button',{name:'Estadísticas',exact:true}).click();await page.getByLabel('Formato de estadísticas',{exact:true}).waitFor();
 assert.equal(await tables.locator('thead').first().getByRole('columnheader').count(),13);
 assert.deepEqual(await design(),summaryDesign,'Full tables must retain their visual hierarchy');
 assert.deepEqual(await tables.locator('.live-box-name').allTextContents(),summaryNames);
 assert.deepEqual(await tables.locator('tbody td.live-stat-points').allTextContents(),summaryPoints);
 await page.getByRole('button',{name:'Esenciales',exact:true}).click();assert.equal(await tables.locator('thead').first().getByRole('columnheader').count(),6);assert.deepEqual(await design(),summaryDesign);
 await page.getByRole('button',{name:'Todas',exact:true}).click();
 const scroll=tables.locator('.live-box-scroll').first();await scroll.scrollIntoViewIfNeeded();
 assert.equal(await scroll.evaluate(e=>{const th=e.querySelector('tbody tr:not(.live-box-group) th'),left=th.getBoundingClientRect().left;e.scrollLeft=e.scrollWidth;return Math.abs(th.getBoundingClientRect().left-left)<2;}),true,'Player identity must stay visible during horizontal scrolling');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(width<=760)assert.equal(await tables.locator('.sl-player-tools .icon').first().evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}),true);
 await scroll.evaluate(e=>e.scrollLeft=0);await tables.locator('.live-box-team').first().screenshot({path:join(output,'boxscore-full-'+width+'.png')});
 await nav.getByRole('button',{name:'Resumen',exact:true}).click();assert.equal(await tables.count(),0);await page.locator('.live-recent-panel').screenshot({path:join(output,'boxscore-summary-'+width+'.png')});await nav.getByRole('button',{name:'Estadísticas',exact:true}).click();await tables.waitFor();
 await page.evaluate(()=>document.documentElement.dataset.theme='light');assert.deepEqual(await tables.locator('.live-box-name').allTextContents(),summaryNames);await tables.locator('.live-box-team').first().screenshot({path:join(output,'boxscore-light-'+width+'.png')});
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');
 console.log('PASS boxscore',width,'compact broadcast summary and consistent full/essential design, portraits, values, player dialog, sticky identity, touch targets and viewport bounds');
}
