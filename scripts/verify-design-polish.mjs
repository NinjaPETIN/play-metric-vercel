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
  assert.equal(await table.locator('tbody td.catalog-numeric-cell').first().evaluate(e=>getComputedStyle(e).textAlign),'right');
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
 const originalTheme=await page.evaluate(()=>document.documentElement.dataset.theme);
 for(const theme of ['dark','light']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
  assert.ok(await page.locator('.catalog-player-card').first().evaluate(e=>{
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.width=canvas.height=1;
   const luminance=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);};
   const fg=luminance(getComputedStyle(e.querySelector('.catalog-average-cell>span')).color),bg=luminance(getComputedStyle(e).backgroundColor);return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)>=4.5;
  }),'Statistic units retain readable contrast in '+theme);
 }
 await page.evaluate(value=>document.documentElement.dataset.theme=value,originalTheme??'dark');
 await page.setViewportSize({width,height:280});
 const injury=page.locator('.catalog-name-row .player-injury-badge button').first();await injury.scrollIntoViewIfNeeded();
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await injury.focus();await page.keyboard.press('Enter');
 const popup=page.locator('[data-injury-popup]');await popup.waitFor();
 assert.equal(await popup.evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight;}),true,'Injury details fit a short viewport');
 await page.keyboard.press('PageDown');assert.ok(await popup.evaluate(e=>e.scrollTop)>0,'Injury details can be scrolled with the keyboard');
 await page.keyboard.press('Escape');await popup.waitFor({state:'hidden'});await page.setViewportSize({width,height:600});
 // CSS zoom exercises reflow and larger controls independently of device pixel density.
 await page.evaluate(()=>document.documentElement.style.zoom='1.5');
 assert.equal(await fits(),true,'150% zoom keeps the page within its viewport');
 await page.evaluate(()=>document.documentElement.style.zoom='');
 await page.route('**/api/nba/headshot/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40" fill="#7955d7"/></svg>'}));
 await page.reload();await page.waitForFunction(()=>document.querySelector('.catalog-player-cards .catalog-photo')?.dataset.imageState==='loaded');
 assert.equal(await page.locator('.catalog-player-cards .catalog-photo>span').count(),0,'No initials behind transparent portraits');
 await page.locator('.catalog-name-button').first().click();await page.locator('.editorial-player').waitFor();
 await page.setViewportSize({width,height:420});
 const more=page.locator('.more-analysis-actions').first(),summary=more.locator('summary');await summary.scrollIntoViewIfNeeded();await summary.focus();await page.keyboard.press('ArrowDown');
 const options=more.getByRole('group',{name:'Opciones del análisis'});await options.waitFor();
 assert.equal(await options.evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight;}),true,'Analysis options fit a short viewport');
 await page.keyboard.press('End');assert.equal(await options.evaluate(e=>e.contains(document.activeElement)),true);
 await page.keyboard.press('Escape');assert.equal(await more.evaluate(e=>e.open),false);assert.equal(await summary.evaluate(e=>e===document.activeElement),true);
 assert.equal(await fits(),true);
 console.log('✓ Design polish '+width+': long names, sticky identity, sorted cells, keyboard scroll, failed/loaded portraits, short viewport and 150% zoom');
}
