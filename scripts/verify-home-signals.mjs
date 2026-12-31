// Synthetic data lives only in this browser fixture, never in production routes.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import sharp from 'sharp';
import {pathToFileURL} from 'node:url';
const AxeBuilder=process.env.AXE_MODULE?(await import(pathToFileURL(process.env.AXE_MODULE).href)).default:null;
async function audit(page){if(!AxeBuilder)return;const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();assert.deepEqual(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[]);}
import {workspaceArchitectureFixture} from './workspace-architecture-fixture.mjs';
import {mockBrowserData,player,dataset,calendar} from './browser-fixtures.mjs';
import {publicCatalog} from '../lib/public-access.ts';
import {defaultCatalogOptions} from '../lib/catalog-summary.ts';
const origin='http://statlane.test',output='.test-results/home-signals';await mkdir(output,{recursive:true});
const now=Date.now(),future={...calendar.games[0],id:'0022600999',home:'LAL',away:'BOS',status:1,startsAt:new Date(now+86400000).toISOString(),awayScore:null,homeScore:null};
const raw=Array.from({length:7},(_,i)=>({...player,id:i?String(2000+i):'2544',name:i?'Jugador de prueba '+i:player.name,lines:{...player.lines,points:9.5},games:player.games.map((g,n)=>({...g,points:i===6?(n<5?2:22):(n<5?24+i:12+i),rebounds:5,assists:5}))}));
const rank={metric:'points',rank:29,teams:30,games:20,average:124};
const pages={home:await workspaceArchitectureFixture('home'),analysis:await workspaceArchitectureFixture('analysis',{query:'players=2544&stat=points&last=10&season=2026&minutes=20&line=9.5'})};
const browser=await chromium.launch();try{for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:1000},isMobile:width<=760,hasTouch:width<=760}),page=await context.newPage(),errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 try{
 await mockBrowserData(page);
 await page.route('**/api/nba/calendar',r=>r.fulfill({json:{...calendar,games:[future]}}));
 await page.route('**/api/nba/team-defense?**',r=>r.fulfill({json:new URL(r.request().url()).searchParams.has('period')?{positions:{forward:{BOS:[{...rank,average:43}]}}}:{teams:{BOS:[rank]}}}));
 await page.route('**/api/research/radar?**',r=>r.fulfill({json:publicCatalog({...dataset,players:raw},{...defaultCatalogOptions,last:Number(new URL(r.request().url()).searchParams.get('last')),market:'all'})}));
 await page.route('**/api/v1/players/*?**',r=>r.fulfill({json:{...dataset,players:[raw[0]]}}));
 await page.route('**/api/account/watchlist',r=>r.fulfill({json:{players:[],teams:[]}}));
 await page.route('**/api/research/mesa',r=>r.fulfill({json:{desks:[]}}));
 await page.route(origin+'/__signals',r=>r.fulfill({contentType:'text/html',body:pages.home}));
 await page.route(origin+'/mesa?**',r=>r.fulfill({contentType:'text/html',body:pages.analysis}));
 await page.goto(origin+'/__signals');
 const signals=page.getByRole('region',{name:'Señales del historial',exact:true});await signals.getByRole('heading',{name:'El momento de cada jugador'}).waitFor();
 const streaks=signals.getByRole('region',{name:'En racha',exact:true}),matchups=signals.getByRole('region',{name:'Cruces para revisar',exact:true}),up=signals.getByRole('region',{name:'Por encima de lo habitual',exact:true}),down=signals.getByRole('region',{name:'Por debajo de lo habitual',exact:true});
 await matchups.getByRole('listitem').nth(3).waitFor();assert.equal(await streaks.getByRole('listitem').count(),4);await streaks.getByRole('button',{name:/Ver más/}).click();assert.equal(await streaks.getByRole('listitem').count(),6);await streaks.getByRole('button',{name:'Ver menos'}).click();await streaks.getByRole('combobox',{name:'Dirección de rachas'}).selectOption('under');assert.ok((await streaks.innerText()).includes('Menos de'));await streaks.getByRole('combobox',{name:'Dirección de rachas'}).selectOption('over');assert.ok(await down.getByRole('listitem').count());assert.equal(new URL(await up.getByRole('link').first().getAttribute('href'),origin).searchParams.get('last'),'10');
 await page.getByRole('group',{name:'Muestra del inicio',exact:true}).getByRole('button',{name:'L5',exact:true}).click();await page.waitForFunction(()=>document.querySelector('a[href*="/mesa?"][href*="last=5"]'));await up.getByRole('link').first().waitFor();assert.equal(new URL(await up.getByRole('link').first().getAttribute('href'),origin).searchParams.get('last'),'5');
 for(const theme of ['dark','light']){if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:theme==='dark'?'Activar modo oscuro':'Activar modo claro',exact:true}).click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await audit(page);await signals.screenshot({path:output+'/signals-'+theme+'-'+width+'.png'});}console.log('PASS home signals',width);
 const card=await matchups.getByRole('link').first().getAttribute('href');await page.goto(origin+card);const hero=page.locator('header[aria-label="Resumen del jugador"]');await hero.getByRole('heading',{name:'LeBron James',exact:true}).waitFor();await hero.getByText('Cruce defensivo',{exact:true}).click();await hero.getByText(/43 puntos permitidos/).waitFor();assert.ok(await hero.locator('a[href*="/partidos/"] .team-logo').evaluate(e=>{const r=e.getBoundingClientRect();return r.width<=28&&r.height<=28;}));assert.ok((await hero.innerText()).includes('29.º de 30'));
 const bars=page.getByRole('group',{name:'Resultados por partido',exact:true});assert.equal(await bars.locator('button time').count(),10);await bars.locator('button').first().focus();await page.keyboard.press('ArrowRight');assert.ok(await bars.locator('button').nth(1).evaluate(e=>e===document.activeElement));
 for(const theme of ['dark','light']){if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:theme==='dark'?'Activar modo oscuro':'Activar modo claro',exact:true}).click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await audit(page);await page.screenshot({path:output+'/profile-'+theme+'-'+width+'.png',fullPage:true});}
 await hero.locator('summary[aria-label=\"Más acciones del jugador\"]').click();await hero.getByRole('button',{name:'Crear tarjeta del análisis',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Compartir análisis',exact:true});await dialog.locator('[data-export-state="ready"]').count();await page.waitForFunction(()=>document.querySelector('.sl-share-dialog')?.dataset.exportState==='ready',{timeout:30000});
 const preview=dialog.locator('img.share-png-preview');await preview.waitFor();await audit(page);await dialog.screenshot({path:output+'/export-'+width+'.png'});const url=await preview.getAttribute('src'),bytes=await page.evaluate(async url=>Array.from(new Uint8Array(await(await fetch(url)).arrayBuffer())),url);const meta=await sharp(Buffer.from(bytes)).metadata();assert.equal(meta.width,1080);assert.equal(meta.height,1350);await sharp(Buffer.from(bytes)).toFile(output+'/analysis-'+width+'.png');await dialog.getByRole('button',{name:'Cerrar tarjeta para compartir'}).click();
 const snow=page.getByTestId('holiday-snowfield'),rect=await snow.boundingBox();assert.ok(rect.width>=width&&rect.height>=1000);const flake=snow.locator('i').first(),before=await flake.evaluate(e=>getComputedStyle(e).transform);await page.waitForTimeout(200);assert.notEqual(await flake.evaluate(e=>getComputedStyle(e).transform),before);await page.route('**/api/nba/team-defense?**',r=>r.fulfill({status:503,json:{error:'QA unavailable'}}));await page.reload();await hero.getByText('Cruce defensivo',{exact:true}).click();await hero.getByRole('button',{name:'Reintentar',exact:true}).waitFor();assert.equal(await hero.locator('[data-grade="A+"]').count(),0);await page.route('**/api/nba/team-defense?**',r=>r.fulfill({json:{teams:{BOS:[rank]}}}));await hero.getByRole('button',{name:'Reintentar',exact:true}).click();await hero.getByText(/124 puntos permitidos/).waitFor();assert.deepEqual(errors,[]);console.log('PASS signals, filtered links, profile, defensive context, keyboard chart, real PNG, themes and moving snow',width);
 }finally{await context.close();}
}}finally{await browser.close();}
