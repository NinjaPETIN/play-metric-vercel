import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData} from './browser-fixtures.mjs';
export async function verifyCatalogDistribution({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 if(!page.url().startsWith(origin+'/'))await page.goto(origin+'/robots.txt');
 await page.evaluate(()=>localStorage.removeItem('pm:metrics:consent'));
 await page.setViewportSize({width,height:960});await page.goto(origin+'/?snapshot=1');await page.mouse.move(0,0);
 await page.getByRole('group',{name:'Vista de resultados'}).waitFor();await page.getByRole('button',{name:'Tarjetas',exact:true}).click();await page.locator('.catalog-player-card').first().waitFor();
 const context=page.getByRole('complementary',{name:'Contexto estadístico'}),disclosure=context.locator('.catalog-context-panel'),footer=page.getByRole('contentinfo',{name:'Pie de Statlane'});
 await disclosure.waitFor({state:'attached'});await footer.waitFor();
 assert.equal(await footer.evaluate(e=>e.parentElement.lastElementChild===e),true,'The footer is the final workspace element');
 assert.equal(await page.evaluate(()=>document.querySelector('.site-footer').getBoundingClientRect().top>=document.querySelector('.main-grid').getBoundingClientRect().bottom-1),true,'Context cannot fall below the footer');
 if(width>1080){
  assert.equal(await disclosure.evaluate(e=>e.open),true);
  assert.equal(await context.evaluate(e=>e.getBoundingClientRect().left>=document.querySelector('.main-grid>main').getBoundingClientRect().right),true,'Desktop context sits beside the catalog');
 }else{
  assert.equal(await disclosure.evaluate(e=>e.open),false,'Mobile context starts compact');
  await disclosure.locator(':scope>summary').click();await context.getByRole('region',{name:'Destacados',exact:true}).waitFor();assert.equal(await disclosure.evaluate(e=>e.open),true);
  await disclosure.locator(':scope>summary').click();assert.equal(await disclosure.evaluate(e=>e.open),false);
 }
 assert.equal(await page.locator('.catalog-footnote').count(),0);
 assert.equal(await page.locator('.catalog-scope-summary').count(),0,'Default filters do not need a repeated explanatory banner');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('.main-grid').screenshot({path:join(output,'catalog-distribution-'+width+'.png')});
 const preferences=footer.locator('.footer-preferences');assert.equal(await preferences.evaluate(e=>e.open),false);
 await preferences.locator('summary').click();const consent=preferences.getByRole('checkbox',{name:/Métricas de uso opcionales/});assert.equal(await consent.isChecked(),false);
 await consent.check();assert.equal(await page.evaluate(()=>localStorage.getItem('pm:metrics:consent')),'yes-v2');await consent.uncheck();
 assert.equal(await preferences.locator(':scope>div').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}),true);
 await preferences.locator('summary').click();await footer.screenshot({path:join(output,'site-footer-'+width+'.png')});
 console.log('✓ Catalog distribution '+width+': context beside data/compact mobile disclosure, footer last, concise defaults, privacy preferences and no overflow');
}

