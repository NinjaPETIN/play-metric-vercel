import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData} from './browser-fixtures.mjs';

export async function verifyLandingRotation({page:parent,width,origin,output}){
 const context=await parent.context().browser().newContext({viewport:{width,height:1000},isMobile:width<761,hasTouch:width<761});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await mockBrowserData(page);await page.route('**/api/promotions',r=>r.fulfill({json:{holiday:true,promotion:null}}));await page.clock.install();
  const dataReady=Promise.all(['/api/nba/calendar','/api/nba/live'].map(path=>page.waitForResponse(response=>new URL(response.url()).pathname===path)));await page.goto(origin+'/');await dataReady;const hero=page.locator('[data-landing-rotation]');await hero.waitFor();
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-hero-portraits] img')].every(e=>e.complete&&e.naturalWidth>0));await page.evaluate(async()=>{await Promise.all(['400 60px StatlaneDisplay','400 14px Poppins','500 14px Poppins','600 14px Poppins','800 14px Poppins'].map(font=>document.fonts.load(font)));await document.fonts.ready;});await page.waitForFunction(()=>!document.querySelector('[data-landing-rotation] [aria-label="Marcador de la jornada"]').textContent.includes('Cargando'));
  // Flush queued hydration/layout frames after the font and feed responses settle.
  await page.clock.runFor(100);await page.mouse.move(0,0);assert.equal(await hero.getAttribute('data-slide'),'shai');assert.equal(await hero.getByRole('button').count(),0,'No player controls');
  const layout=()=>hero.evaluate(e=>{const size=node=>{const box=node.getBoundingClientRect(),style=getComputedStyle(node);return {height:box.height,width:box.width,font:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight};};return {hero:size(e),copy:size(e.children[0]),heading:size(e.querySelector('h1')),paragraph:size(e.querySelector('p')),art:size(e.children[1]),stage:size(e.querySelector('[data-hero-preview]').parentElement),previews:[...e.querySelectorAll('[data-hero-preview]')].map(size),score:size(e.querySelector('[aria-label="Marcador de la jornada"]'))};});const initialLayout=await layout();
  const initial=await hero.boundingBox(),cta=await hero.getByRole('link',{name:'Abrir el laboratorio',exact:true}).boundingBox();
  for(const [id,name,heading,hits] of [['luka','Luka Dončić','Más allá del promedio.',6],['jokic','Nikola Jokić','Los números cambian. El contexto importa.',8],['curry','Stephen Curry','Tu próxima pregunta empieza acá.',7],['shai','Shai Gilgeous-Alexander','Cada partido. Otra lectura.',7]]){
   await page.clock.fastForward(8100);await page.waitForFunction(id=>document.querySelector('[data-landing-rotation]')?.dataset.slide===id,id);
   assert.equal(await hero.locator('h1').getAttribute('aria-label'),heading);assert.equal(await hero.locator('img[data-active=true]').getAttribute('alt'),name);
   const preview=hero.locator('[data-hero-preview][data-active=true]');assert.equal(await preview.locator('[data-hit=true]').count(),hits);assert.equal(await preview.getByText(name,{exact:true}).count(),1);
   assert.equal(await hero.getByRole('link',{name:'Analizar jugadores',exact:true}).count(),1,'Hidden previews cannot add tab stops');
   assert.equal(await hero.locator('h1').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,'Every slogan fits');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   const next=await hero.boundingBox(),button=await hero.getByRole('link',{name:'Abrir el laboratorio',exact:true}).boundingBox();assert.ok(Math.abs(initial.height-next.height)<1,JSON.stringify({id,initial:initialLayout,next:await layout()}));assert.ok(Math.abs(cta.y-button.y)<1,'Buttons must not jump between slogans');
  }
  const state=await hero.getAttribute('data-slide');await hero.locator('[data-hero-preview][data-active=true]').hover();await page.clock.fastForward(16500);assert.equal(await hero.getAttribute('data-slide'),state,'Hover pauses rotation');
  await hero.locator('[data-hero-preview][data-active=true] [data-hit]').first().focus();await page.mouse.move(0,0);await page.clock.fastForward(16500);assert.equal(await hero.getAttribute('data-slide'),state,'Keyboard and touch focus pause rotation');
  await page.getByRole('link',{name:'Statlane, inicio',exact:true}).focus();await page.clock.fastForward(8100);await page.waitForFunction(state=>document.querySelector('[data-landing-rotation]').dataset.slide!==state,state);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);const reduced=await hero.getAttribute('data-slide');await page.clock.fastForward(16500);assert.equal(await hero.getAttribute('data-slide'),reduced,'Reduced motion keeps a still cover');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'));});await page.clock.fastForward(16500);assert.equal(await hero.getAttribute('data-slide'),reduced,'Background tabs pause');
  await page.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));});await page.clock.fastForward(8100);await page.waitForFunction(state=>document.querySelector('[data-landing-rotation]').dataset.slide!==state,reduced);
  await page.screenshot({path:join(output,'landing-rotation-'+width+'.png')});
  await page.route('**/_next/image?**',route=>new URL(route.request().url()).searchParams.get('url')?.includes('1629029.png')?route.fulfill({status:404,body:''}):route.fallback());
  await page.goto(origin+'/');await page.waitForFunction(()=>document.querySelector('[data-player=luka]')?.dataset.failed==='true');await page.waitForFunction(()=>document.querySelector('[data-player=jokic]')?.naturalWidth>0);await page.mouse.move(0,0);await page.clock.fastForward(8100);await page.waitForFunction(()=>document.querySelector('[data-landing-rotation]')?.dataset.slide==='jokic');
  await page.goto(origin+'/?snapshot=1&view=explore');await page.locator('.edition-cover').waitFor();assert.equal(await page.locator('[data-landing-rotation],[data-landing-content]').count(),0,'The workspace cannot show the public rotation');
  assert.deepEqual(errors,[]);console.log('✓ Rotating cover '+width+': four synchronized portraits/slogans, accurate example bars, stable layout, no controls, pause/resume, reduced motion, failed image skip and workspace separation');
 }finally{await context.close();}
}
