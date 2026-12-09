import assert from 'node:assert/strict';
import {join} from 'node:path';

export async function verifyProfessionalFinish({page,width,origin,output}){
 const previous=page.url();
 await page.goto(origin+'/jugadores/lebron-james?snapshot=1&stat=points&season=2026&last=5&venue=home&line=23.5');
 const chips=page.getByRole('group',{name:'Filtros activos del análisis'});await chips.waitFor();
 const local=chips.getByRole('button',{name:'Quitar filtro: Local',exact:true}),period=chips.getByRole('button',{name:'Quitar filtro: Últimos 5',exact:true});await local.waitFor();await period.waitFor();
 await chips.getByRole('button',{name:/Editar referencia:/}).click();
 assert.equal(await page.evaluate(()=>document.activeElement?.matches('[data-line-editor]')),true);
 await local.click();await local.waitFor({state:'hidden'});assert.equal(await period.count(),1);
 await page.waitForFunction(()=>document.activeElement?.classList.contains('analysis-context-chips'));
 await chips.getByRole('button',{name:'Restablecer línea personalizada',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('.analysis-context-chips button[aria-label="Restablecer línea personalizada"]'));
 assert.match(await chips.innerText(),/19,5/);assert.equal(await period.count(),1);
 await period.click();await chips.getByText('Todo el historial',{exact:true}).waitFor();
 assert.equal(await chips.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}),true);
 if(width<761)for(const button of await chips.locator('button').all())assert.ok((await button.boundingBox()).height>=44);
 await chips.evaluate(e=>window.scrollTo(0,e.closest('.profile-analysis-head').getBoundingClientRect().top+scrollY-220));
 await page.screenshot({path:join(output,'professional-analysis-'+width+'.png')});
 const overview=page.locator('.player-overview');await overview.evaluate(e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-220));
 await page.screenshot({path:join(output,'professional-profile-'+width+'.png')});
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await chips.locator('button').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await page.evaluate(()=>document.documentElement.dataset.theme='light');
 await page.screenshot({path:join(output,'professional-light-'+width+'.png')});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto(previous);await page.locator('.editorial-player').waitFor();
 console.log('✓ Professional finish '+width+': independent filter removal, reference reset, keyboard focus, touch targets, section preservation, reduced motion and light/dark bounds');
}
