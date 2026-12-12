import assert from 'node:assert/strict';
import {join} from 'node:path';

export async function verifyStatisticsFinish({page,width,output}){
 assert.deepEqual(await page.locator('.profile-analysis-main [id^="perfil-"]').evaluateAll(nodes=>nodes.map(e=>e.id)),['perfil-tendencia','perfil-muestras','perfil-investigar','perfil-cronologia','perfil-tiro','perfil-partidos']);
 const chart=page.locator('#perfil-tendencia .ux-chart'),bars=chart.locator('.ux-chart-bar');
 await chart.scrollIntoViewIfNeeded();
 assert.ok(await bars.count()>0);
 for(const index of [0,(await bars.count())-1]){
  const bar=bars.nth(index);
  if(width<761)await bar.tap();else await bar.hover();
  await chart.locator('.ux-chart-inspector strong').waitFor();
  assert.equal(await bar.getAttribute('data-active'),'true');
  const inspector=chart.locator('.ux-chart-inspector');
  assert.equal(await inspector.evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth;}),true);
  const tooltip=chart.locator('.ux-chart-tooltip');
  if(width>=761){
   await page.waitForFunction(()=>document.querySelector('#perfil-tendencia .ux-chart-tooltip')?.dataset.positioned==='true');
   assert.equal(await tooltip.evaluate(e=>{const b=e.getBoundingClientRect(),root=e.closest('.ux-chart').getBoundingClientRect(),caption=e.closest('.ux-chart').querySelector('.ux-chart-caption').getBoundingClientRect();return b.left>=root.left&&b.right<=root.right&&b.top>=caption.bottom&&b.bottom<=innerHeight;}),true);
  }else{
   assert.equal(await tooltip.isVisible(),false);
   assert.equal(await inspector.evaluate(e=>e.getBoundingClientRect().top>=e.closest('.ux-chart').querySelector('.ux-chart-scroll').getBoundingClientRect().bottom),true);
  }
 }
 await chart.screenshot({path:join(output,'statistics-chart-'+width+'.png')});
 await chart.getByRole('button',{name:'Limpiar selección del gráfico'}).click();
 const actions=page.locator('.research-export-actions');
 await actions.getByRole('button',{name:'Descargar análisis',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Descargar análisis',exact:true});await dialog.waitFor();
 assert.equal(await dialog.evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth;}),true);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 if(width<1181){await actions.locator('.more-analysis-actions>summary').click();await actions.getByRole('button',{name:'Abrir filtros del análisis'}).click();const filters=page.getByRole('dialog',{name:'Filtros',exact:true});await filters.waitFor();await filters.getByRole('button',{name:'Cerrar',exact:true}).click();await filters.waitFor({state:'hidden'});}
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('✓ Statistics finish '+width+': tooltip bounds, first/last bars, mobile detail below chart, export preview and filters');
}
