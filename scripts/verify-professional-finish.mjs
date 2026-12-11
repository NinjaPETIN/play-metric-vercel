import assert from 'node:assert/strict';
import {join} from 'node:path';
export async function verifyProfessionalFinish({page,width,origin,output}){
 const previous=page.url();await page.goto(origin+'/jugadores/lebron-james?snapshot=1&stat=points&season=2026&last=5&venue=home&line=23.5');
 const chips=page.getByRole('group',{name:'Filtros activos del análisis'}),local=chips.getByRole('button',{name:'Quitar filtro: Local',exact:true});await local.waitFor();
 const input=page.getByRole('spinbutton',{name:'Línea de análisis'});await input.focus();assert.equal(await input.inputValue(),'23.5');
 if(width<761)assert.ok((await local.boundingBox()).height>=44);
 await local.click();await local.waitFor({state:'hidden'});await page.waitForFunction(()=>document.activeElement?.matches('[data-line-editor]'));
 await page.getByRole('button',{name:'Restablecer línea personalizada',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.research-reset-line'));assert.equal(await input.inputValue(),'19.5');
 const periods=page.locator('.sample-periods');await periods.getByRole('button',{name:/^Todo/}).click();assert.equal(await periods.getByRole('button',{name:/^Todo/}).getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('.analysis-inspector').count(),0);assert.equal(await page.locator('.research-sample-details').getAttribute('open'),null);
 await input.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'professional-analysis-'+width+'.png')});await page.evaluate(()=>document.documentElement.dataset.theme='light');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:join(output,'professional-light-'+width+'.png')});
 await page.goto(previous);await page.locator('.editorial-player').waitFor();console.log('✓ Professional finish '+width+': filter removal, reference reset, keyboard focus, period selection, compact defaults and theme bounds');
}
