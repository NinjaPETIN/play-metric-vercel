import assert from 'node:assert/strict';
import {join} from 'node:path';
import {workspaceArchitectureFixture} from './workspace-architecture-fixture.mjs';
import {editorialFixture} from './editorial-fixture.mjs';
const cached=new Map();
async function fixture(view){if(!cached.has(view))cached.set(view,workspaceArchitectureFixture(view));return cached.get(view);}
export async function verifyWorkspaceArchitecture({page,width,origin,output}){
 const labels=['Inicio','Jugadores','Partidos','La libreta','Seguimiento','Comunidad'];
 await page.goto(origin+'/inicio');await page.getByRole('heading',{name:'Hoy en la NBA',exact:true}).waitFor();
 const navigation=page.getByRole('navigation',{name:width<=760?'Navegación de experiencias':'Herramientas de Statlane',exact:true});
 assert.equal(await navigation.getByRole('link').count(),6);
 for(const name of labels)await navigation.getByRole('link',{name,exact:true}).waitFor();
 assert.equal(await navigation.getByRole('button').count(),0,'Mobile primary destinations need no More drawer');
 assert.equal(await page.getByRole('region',{name:'Jornada NBA',exact:true}).count(),1,'Home owns one score strip');
 await page.getByRole('region',{name:'Jugadores de tu inicio',exact:true}).locator('a[href^="/mesa?players="]').first().waitFor();
 for(const theme of ['dark','light']){if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:theme==='dark'?'Activar modo oscuro':'Activar modo claro',exact:true}).click();await page.waitForTimeout(280);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:join(output,'architecture-home-'+theme+'-'+width+'.png')});}
 await navigation.getByRole('link',{name:'Jugadores',exact:true}).click();await page.getByRole('heading',{name:'Jugadores',exact:true}).waitFor();
 await page.getByRole('group',{name:'Jugadores y equipos',exact:true}).getByRole('button',{name:'Equipos',exact:true}).click();
 await page.getByRole('textbox',{name:'Buscar equipo',exact:true}).fill('Lakers');const directory=page.getByRole('region',{name:'Equipos NBA',exact:true});assert.equal(await directory.locator('article').count(),1);assert.equal(await directory.getByRole('link',{name:/Los Angeles Lakers/}).getAttribute('href'),'/equipos/LAL');
 await page.getByRole('group',{name:'Jugadores y equipos',exact:true}).getByRole('button',{name:'Jugadores',exact:true}).click();await page.getByLabel('Buscar jugadores o equipos',{exact:true}).fill('');
 const rows=page.getByRole('region',{name:'Estadísticas de jugadores',exact:true});await rows.locator('tbody tr').first().waitFor();await rows.getByRole('checkbox').nth(0).check();await rows.getByRole('checkbox').nth(1).check();
 const tray=page.getByRole('complementary',{name:'Selección para comparar',exact:true});assert.ok(await tray.evaluate(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.bottom<=innerHeight-(innerWidth<=760?65:0);}));assert.equal(await tray.getByRole('link',{name:'Comparar con Pro',exact:true}).getAttribute('href'),'/planes');
 await page.screenshot({path:join(output,'architecture-selection-'+width+'.png')});await page.getByRole('button',{name:'Limpiar selección del comparador',exact:true}).click();
 await rows.getByRole('link',{name:/^LeBron James/}).click();await page.waitForURL(/\/mesa\?players=2544/);await page.getByRole('heading',{name:'LeBron James',exact:true}).waitFor();
 const sections=page.getByRole('tablist',{name:'Secciones de la ficha',exact:true});await sections.getByRole('tab',{name:'Comparables',exact:true}).waitFor();assert.equal(await sections.getByRole('tab').count(),5);
 await sections.getByRole('tab',{name:'Tiros',exact:true}).click();await page.locator('.profile-shot-map').waitFor();assert.equal(await page.locator('.profile-shot-map').count(),1);
 await page.getByRole('button',{name:'L5',exact:true}).click();await page.locator('.profile-shot-map').getByText(/5 partidos/).first().waitFor();
 await sections.getByRole('tab',{name:'Contexto',exact:true}).click();await page.getByRole('tabpanel',{name:'Contexto del jugador',exact:true}).waitFor();
 await sections.getByRole('tab',{name:'Partidos',exact:true}).click();await page.getByRole('tabpanel',{name:'Historial de la muestra',exact:true}).waitFor();
 await sections.getByRole('tab',{name:'Rendimiento',exact:true}).click();await page.getByRole('button',{name:'L10',exact:true}).click();
 for(const theme of ['dark','light']){if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:theme==='dark'?'Activar modo oscuro':'Activar modo claro',exact:true}).click();await page.waitForTimeout(250);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:join(output,'architecture-profile-'+theme+'-'+width+'.png')});}
 const auth=await editorialFixture();await page.route('**/__architecture-analysis',route=>route.fulfill({contentType:'text/html',body:auth}));await page.goto(origin+'/__architecture-analysis');await page.getByRole('heading',{name:'LeBron James',exact:true}).waitFor();await page.getByRole('button',{name:'Guardar análisis',exact:true}).click();await page.getByRole('status').filter({hasText:'Análisis guardado en Seguimiento.'}).waitFor();assert.equal(await page.getByRole('dialog',{name:'Compartir análisis',exact:true}).isVisible(),false,'Saving does not open sharing or copy a link');
 const saved=await fixture('following');await page.route('**/__architecture-saved**',route=>route.fulfill({contentType:'text/html',body:saved}));
 await page.goto(origin+'/__architecture-saved?tab=analisis');await page.getByRole('heading',{name:'Tu seguimiento',exact:true}).waitFor();const savedRegion=page.getByRole('region',{name:'Análisis guardados',exact:true});await savedRegion.getByRole('link',{name:/LeBron James/}).waitFor();assert.ok((await savedRegion.getByRole('link',{name:'Abrir análisis',exact:true}).getAttribute('href')).includes('board='));assert.match(await savedRegion.getByRole('link',{name:'Revisar',exact:true}).getAttribute('href'),/^\/seguimiento\/revisar\?player=2544/);
 await savedRegion.getByRole('link',{name:'Revisar',exact:true}).click();await page.waitForURL(/\/seguimiento\/revisar\?/);await page.getByRole('heading',{name:'Revisar análisis',exact:true}).waitFor();
 const home=await fixture('home');await page.route('**/__architecture-home',route=>route.fulfill({contentType:'text/html',body:home}));await page.goto(origin+'/__architecture-home');const resume=page.getByRole('region',{name:'Retomar análisis',exact:true});await resume.locator('a[href*="board="]').waitFor();
 let resolveRead;const held=new Promise(resolve=>{resolveRead=resolve;});await page.route('**/api/research/mesa',async route=>{await held;await route.fulfill({json:{desks:[]}});});
 await page.getByRole('button',{name:'Cambiar cuenta de prueba',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('[aria-label="Retomar análisis"] a[href*="board="]'));resolveRead();await resume.getByText('Guardá un análisis desde la ficha de un jugador.',{exact:true}).waitFor();await page.unroute('**/api/research/mesa');
 console.log('PASS workspace architecture',width,'six primary routes, teams, contextual comparison, four profile views, synchronized shots, saved analysis, review and account isolation');
}
