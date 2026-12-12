import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,dataset,player} from './browser-fixtures.mjs';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../lib/catalog-summary.ts';
export async function verifyComparisonSelection({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 const people=[player,{...player,id:'201939',name:'Stephen Curry',team:'GSW',currentTeam:'GSW'},{...player,id:'203999',name:'Nikola Jokić',team:'DEN',currentTeam:'DEN'},{...player,id:'1630162',name:'Anthony Edwards',team:'MIN',currentTeam:'MIN'}];
 await page.route('**/api/account/usage',r=>r.fulfill({json:{plan:'pro',tier:'pro',used:0,limit:null,remaining:null}}));
 await page.route('**/api/v1/players**',r=>{const url=new URL(r.request().url()),id=url.pathname.split('/')[4],options={...defaultCatalogOptions,market:url.searchParams.get('stat')??'all',last:Number(url.searchParams.get('last')??10)};return r.fulfill({json:{...dataset,players:people.filter(p=>!id||p.id===id).map(p=>({...p,catalogStats:summarizeCatalogPlayer(p,options)})),pagination:{page:1,pages:1,total:people.length,limit:100}}});});
 if(!page.url().startsWith(origin+'/'))await page.goto(origin+'/robots.txt');
 await page.evaluate(()=>{for(const key of Object.keys(sessionStorage))if(key.includes(':catalog-display:')||key.includes(':quick-compare:'))sessionStorage.removeItem(key);});
 await page.setViewportSize({width,height:960});await page.goto(origin+'/?view=markets&snapshot=1');
 await page.locator('.catalog-player-card').filter({hasText:'Stephen Curry'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Tarjetas',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.catalog-data-table').count(),0);
 const pick=name=>page.locator('.catalog-player-cards').getByRole('button',{name:'Comparar '+name,exact:true});
 await pick('LeBron James').click();const tray=page.getByRole('region',{name:'Jugadores para comparar'});await tray.waitFor();assert.equal(await tray.getByRole('button',{name:'Comparar selección'}).isDisabled(),true);
 await pick('Stephen Curry').click();await pick('Nikola Jokić').click();assert.equal(await pick('Anthony Edwards').isDisabled(),true);assert.equal(await tray.locator('.comparison-person').count(),3);
 await tray.getByRole('button',{name:'Quitar de comparación: LeBron James',exact:true}).click();assert.equal(await pick('LeBron James').getAttribute('aria-pressed'),'false');assert.equal(await pick('Anthony Edwards').isEnabled(),true);await pick('Anthony Edwards').click();
 await tray.screenshot({path:join(output,'comparison-selection-'+width+'.png')});
 if(width>=761){await page.getByRole('button',{name:'Tabla',exact:true}).click();const table=page.locator('.catalog-data-table');assert.match(await table.locator('thead th').first().innerText(),/Jugador/);assert.equal(await table.locator('tbody input[type=checkbox]').count(),0);await table.getByRole('button',{name:'Comparar Stephen Curry',exact:true}).click();}
 else await pick('Stephen Curry').click();
 assert.equal(await tray.locator('.comparison-person').count(),2);await tray.getByRole('button',{name:'Comparar selección'}).click();
 const panel=page.getByRole('region',{name:'Comparación de la selección'});await panel.waitFor();await panel.getByLabel('Jugador 1 para comparar',{exact:true}).waitFor();assert.equal(await panel.getByLabel('Jugador 1 para comparar',{exact:true}).inputValue(),'203999');assert.equal(await panel.getByLabel('Jugador 2 para comparar',{exact:true}).inputValue(),'1630162');
 await panel.getByLabel('Estadística común',{exact:true}).selectOption('rebounds');await panel.getByRole('spinbutton',{name:'Línea común de comparación',exact:true}).fill('8.5'); await panel.getByRole('button',{name:'Cerrar comparación',exact:true}).click();await panel.waitFor({state:'hidden'});assert.equal(await tray.locator('.comparison-person').count(),2);await tray.getByRole('button',{name:'Comparar selección'}).click();await panel.waitFor();assert.equal(await panel.getByLabel('Estadística común',{exact:true}).inputValue(),'rebounds');assert.equal(await panel.getByRole('spinbutton',{name:'Línea común de comparación',exact:true}).inputValue(),'8.5');await panel.getByRole('button',{name:'Cerrar comparación',exact:true}).click();await panel.waitFor({state:'hidden'});
 await tray.getByRole('button',{name:'Vaciar',exact:true}).click();await tray.waitFor({state:'hidden'});assert.equal(await page.locator('.comparison-pick[aria-pressed=true]').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('✓ Comparison selection '+width+': visual default, portraits, add/remove, capacity, table without checkboxes, synchronized state, actual comparison and clear');
}
