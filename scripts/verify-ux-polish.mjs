import assert from 'node:assert/strict';
import {join} from 'node:path';
import {editorialFixture} from './editorial-fixture.mjs';
import {reviewOpenWindows} from './review-open-windows.mjs';
export async function verifyUxPolish({page,width,origin,output}){
 // Uses the disposable identity and API fixtures installed by verifyEditorial.
 await page.goto(origin+'/explorar');await page.getByRole('region',{name:'Estadísticas de jugadores',exact:true}).locator('tbody tr').first().waitFor();
 const query=page.getByLabel('Buscar jugadores o equipos',{exact:true});await query.fill('James');
 const compare=page.getByRole('checkbox',{name:'Comparar a LeBron James',exact:true});await compare.check();
 const table=page.getByRole('region',{name:'Estadísticas de jugadores',exact:true});await table.scrollIntoViewIfNeeded();
 await page.getByRole('link',{name:/LeBron James/}).first().scrollIntoViewIfNeeded();const before=await page.evaluate(()=>scrollY);
 await page.getByRole('link',{name:/LeBron James/}).first().click();await page.getByRole('group',{name:'Resultados por partido',exact:true}).waitFor();
 await page.goBack();await query.waitFor();await table.locator('tbody tr').first().waitFor();
 assert.equal(await query.inputValue(),'James');assert.equal(await compare.isChecked(),true,'Comparison selection survives opening a player and returning');
 await page.waitForFunction(y=>Math.abs(scrollY-y)<60,before);await page.getByRole('button',{name:'Quitar búsqueda',exact:true}).click();assert.equal(await query.inputValue(),'');
 // Native filtering keeps keyboard focus inside the panel and discards cancelled edits.
 const trigger=page.getByRole('button',{name:'Filtros',exact:true});await trigger.click();
 const playerFilters=page.getByRole('dialog',{name:'Filtros de jugadores',exact:true});await playerFilters.waitFor();
 await page.getByLabel('Minutos promedio mínimos',{exact:true}).fill('18');await page.keyboard.press('Tab');
 assert.ok(await playerFilters.evaluate(el=>el.contains(document.activeElement)),'Filter keyboard focus stays inside the panel');
 await page.keyboard.press('Escape');await playerFilters.waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('button[aria-label="Filtros"]')?.getAttribute('aria-expanded')==='false');assert.equal(await trigger.getAttribute('aria-expanded'),'false');
 assert.ok(await trigger.evaluate(el=>el===document.activeElement),'Closing filters returns focus to the trigger');
 await trigger.click();assert.equal(await page.getByLabel('Minutos promedio mínimos',{exact:true}).inputValue(),'0');
 await reviewOpenWindows(page,{width,output,label:'filtros-jugadores'});await page.screenshot({path:join(output,'product-filter-panel-'+width+'.png')});await page.getByRole('button',{name:'Cerrar filtros de jugadores',exact:true}).click();
 // Pro/Elite fixture comparison retains all players while phones show only two at a time.
 const fixture=await editorialFixture('mesa');await page.route('**/__ux-pro-review',route=>route.fulfill({contentType:'text/html',body:fixture}));await page.goto(origin+'/__ux-pro-review');
 await page.getByRole('region',{name:'Comparación de jugadores',exact:true}).waitFor();await page.getByRole('button',{name:'Agregar o quitar jugadores',exact:true}).click();await page.getByRole('dialog',{name:'Elegir jugadores para comparar',exact:true}).getByRole('button',{name:/Shai Gilgeous-Alexander/}).click();
 const comparison=page.getByRole('region',{name:'Comparación de jugadores',exact:true});await comparison.waitFor();
 assert.equal(await comparison.locator('tbody tr').count(),width<=760?2:3);
 if(width<=760){await comparison.getByRole('button',{name:'Jugadores siguientes',exact:true}).click();await comparison.getByRole('button',{name:'Analizar a Shai Gilgeous-Alexander',exact:true}).click();await page.getByRole('heading',{name:'Shai Gilgeous-Alexander',exact:true}).waitFor();}
 for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await comparison.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await comparison.screenshot({path:join(output,'ux-comparison-'+theme+'-'+width+'.png')});}
 const follow=page.getByRole('button',{name:/^(Seguir a|Dejar de seguir a) (Shai Gilgeous-Alexander|LeBron James)$/}).first();await follow.click();await page.getByRole('status').filter({hasText:/Guardado en tu seguimiento|Se quitó de tu seguimiento/}).waitFor();await page.getByRole('button',{name:'Cerrar confirmación de seguimiento',exact:true}).click();
 await page.getByRole('button',{name:'Filtros del análisis',exact:true}).click();const filters=page.getByRole('dialog',{name:'Filtros del análisis',exact:true});await filters.getByLabel('Localía',{exact:true}).selectOption('away');await filters.getByRole('button',{name:'Aplicar filtros',exact:true}).click();await page.getByRole('button',{name:'Restablecer filtros',exact:true}).click();assert.equal(new URL(page.url()).searchParams.has('venue'),false);
 await page.goto(origin+'/explorar');const snow=page.getByTestId('holiday-snowfield');await snow.waitFor();const rect=await snow.boundingBox();assert.ok(rect&&rect.width>=width&&rect.height>=page.viewportSize().height);const flake=snow.locator('i').first(),start=await flake.evaluate(e=>getComputedStyle(e).transform);await page.waitForTimeout(160);assert.notEqual(await flake.evaluate(e=>getComputedStyle(e).transform),start,'Snow continues moving across the viewport');
 console.log('PASS UX polish',width,'return point, query/selection/scroll, responsive comparison, filters reset, save confirmation and moving full-screen snow');
}
