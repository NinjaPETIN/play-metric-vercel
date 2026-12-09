import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,dataset,player} from './browser-fixtures.mjs';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../lib/catalog-summary.ts';

export async function verifyDesignPolish({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 const longPlayer={...player,name:'Shai Gilgeous-Alexander Nombre compuesto de prueba'};
 await page.route('**/api/v1/players?**',route=>{
  const url=new URL(route.request().url()),options={...defaultCatalogOptions,market:url.searchParams.get('stat')??'all',last:Number(url.searchParams.get('last')??10)};
  return route.fulfill({json:{...dataset,players:[{...longPlayer,catalogStats:summarizeCatalogPlayer(longPlayer,options)}],pagination:{page:1,pages:1,total:1,limit:100}}});
 });
 await page.route('**/api/nba/headshot/**',r=>r.fulfill({status:404,body:''}));
 await page.setViewportSize({width,height:600});await page.goto(origin+'/?view=markets&snapshot=1');
 await page.getByRole('group',{name:'Vista de resultados'}).waitFor();
 const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 if(width>=761){
  await page.getByRole('button',{name:'Tabla',exact:true}).click();
  const table=page.locator('.catalog-data-table'),scroll=page.locator('.catalog-data-table-scroll');
  await table.locator('thead button').filter({hasText:'Promedio'}).click();
  assert.equal(await table.locator('tbody [data-sorted=true]').count(),1);
  assert.match(await table.locator('thead th[aria-sort]:not([aria-sort=none])').innerText(),/Promedio/);
  await table.locator('thead button').filter({hasText:'Jugador'}).click();
  assert.equal(await table.locator('tbody th[data-sorted=true]').count(),1);
  // Constrain the actual scroll container to exercise sticky identity even on a wide PC.
  await scroll.evaluate(e=>e.style.maxWidth='680px');
  const before=await table.locator('tbody th').first().boundingBox();
  await scroll.focus();await page.keyboard.press('ArrowRight');await scroll.evaluate(e=>e.scrollLeft=300);
  const after=await table.locator('tbody th').first().boundingBox();
  assert.ok(Math.abs(before.x-after.x)<2,'Player identity remains visible while the table scrolls: '+JSON.stringify({before,after}));
  await scroll.evaluate(e=>{e.style.maxWidth='';e.scrollLeft=0;});
 }
 await page.getByRole('button',{name:'Tarjetas',exact:true}).click();
 await page.locator('.catalog-name-row .player-injury-badge button').first().waitFor();
 const portrait=page.locator('.catalog-player-cards .catalog-photo').first();
 await page.waitForFunction(()=>document.querySelector('.catalog-player-cards .catalog-photo')?.dataset.imageState==='failed');
 assert.equal(await portrait.locator('img').count(),0);assert.equal(await portrait.locator('span').innerText(),'SG');
 assert.equal(await fits(),true,'Long names and failed images fit the viewport');
 assert.ok(await page.locator('.catalog-player-cards .catalog-name-button').first().evaluate(e=>e.getBoundingClientRect().height<160),'A long name stays readable without an excessively narrow text column');
 await page.locator('.catalog-player-card').first().screenshot({path:join(output,'polish-long-name-'+width+'.png')});
 // CSS zoom exercises reflow and larger controls independently of device pixel density.
 await page.evaluate(()=>document.documentElement.style.zoom='1.5');
 assert.equal(await fits(),true,'150% zoom keeps the page within its viewport');
 await page.evaluate(()=>document.documentElement.style.zoom='');
 await page.route('**/api/nba/headshot/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40" fill="#7955d7"/></svg>'}));
 await page.reload();await page.waitForFunction(()=>document.querySelector('.catalog-player-cards .catalog-photo')?.dataset.imageState==='loaded');
 assert.equal(await page.locator('.catalog-player-cards .catalog-photo>span').count(),0,'No initials behind transparent portraits');
 console.log('✓ Design polish '+width+': long names, sticky identity, sorted cells, keyboard scroll, failed/loaded portraits, short viewport and 150% zoom');
}

