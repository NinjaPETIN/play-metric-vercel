import {verifyLandingRotation} from './verify-landing-rotation.mjs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,calendar,game} from './browser-fixtures.mjs';

export async function verifyLanding({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 await page.route('**/api/promotions',r=>r.fulfill({json:{holiday:true,promotion:null}}));
 await page.setViewportSize({width,height:960});
 await page.goto(origin+'/');await page.locator('[data-landing-content]').waitFor();await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.locator('h1').count(),1);assert.match(await page.locator('h1').innerText(),/La NBA,\s*con otra mirada\./i);
 assert.equal(await page.locator('[data-hero-preview][data-active=true] [data-hit=true]').count(),7);assert.equal(await page.locator('[data-hero-preview][data-active=true] [data-hit=false]').count(),3);
 assert.equal(await page.locator('[data-hero-preview][data-active=true]').getByText('Ejemplo ilustrativo',{exact:true}).count(),1);
 for(const href of ['/?view=markets','/?view=calendar','/comunidad','/planes','/planes#plan-pro','/planes#plan-elite','/privacidad'])assert.ok(await page.locator(`[data-landing-content] a[href="${href}"]`).count(),href+' is reachable');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Public cover fits the viewport');
 const order=await page.locator('[data-landing-content]').evaluate(e=>Array.from(e.children).filter(n=>n.tagName==='SECTION').map(n=>n.getAttribute('aria-labelledby')));
 assert.deepEqual(order,['arena-title','landing-distribution','landing-live','landing-community','landing-plans','landing-faq']);
 const bars=page.locator('[data-hero-preview][data-active=true] [data-hit]');await bars.first().focus();assert.ok(await bars.first().evaluate(e=>getComputedStyle(e.lastElementChild).visibility==='visible'),'Bar explanations are available with a keyboard');
 for(const index of [0,9]){const bar=bars.nth(index);if(width<761)await bar.tap();else await bar.hover();const bounds=await bar.locator('span').boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width,'First and last bar tooltip must fit');}
 const faq=page.getByText('¿Cómo se leen las líneas?',{exact:true});await faq.click();assert.equal(await faq.locator('..').getAttribute('open'),'');assert.match(await faq.locator('..').innerText(),/32 o más/);await faq.click();
 if(width<=760){const toggle=page.getByLabel('Abrir menú de la portada',{exact:true});await toggle.click();await page.getByRole('navigation',{name:'Menú móvil de la portada'}).getByRole('link',{name:'Planes',exact:true}).click();assert.equal(await toggle.locator('..').getAttribute('open'),null);assert.equal(new URL(page.url()).hash,'#planes');await toggle.click();await page.keyboard.press('Escape');assert.equal(await toggle.locator('..').getAttribute('open'),null);}
 await page.goto(origin+'/');await page.locator('[data-landing-content]').waitFor();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:join(output,'landing-'+width+'.png'),fullPage:true});
 await page.getByRole('link',{name:'Crear cuenta gratis',exact:true}).click();await page.waitForURL(/\/login\/registro/);await page.getByRole('heading',{name:'Creá tu cuenta',exact:true}).waitFor();await page.goto(origin+'/');await page.locator('[data-landing-rotation]').getByRole('link',{name:'Explorar estadísticas',exact:true}).click();await page.waitForURL(/view=markets/);await page.locator('.catalog-selection').waitFor();
 await page.goto(origin+'/');await page.locator('[data-landing-content] a[href="/?view=calendar"]').first().click();await page.waitForURL(/view=calendar/);
 await page.goto(origin+'/');await page.getByRole('link',{name:'Ver beneficios de Elite',exact:true}).click();await page.waitForURL(/\/planes#plan-elite/);await page.locator('#plan-elite').waitFor();
 await page.goto(origin+'/');await page.locator('[data-landing-content]').waitFor();
 await page.evaluate(()=>document.documentElement.dataset.theme='light');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Public cover fits in either theme');
 const contrast=await page.locator('[data-landing-content] #comunidad a').evaluate(e=>{const ctx=document.createElement('canvas').getContext('2d'),lum=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);},style=getComputedStyle(e),foreground=lum(style.color),stops=style.backgroundImage.match(/rgba?\([^)]+\)/g)??[style.backgroundColor];return Math.min(...stops.map(color=>{const background=lum(color);return (Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05);}));});assert.ok(contrast>=4.5,'Public cover primary action stays readable');
 await page.goto(origin+'/?snapshot=1&view=explore');await page.locator('.edition-cover').waitFor();await page.locator('.catalog-selection').waitFor();assert.equal(await page.locator('[data-landing-content],#landing-plans,#landing-faq').count(),0,'Workspace must never repeat the public sales cover');assert.equal(await page.locator('#arena-title').count(),1);await page.evaluate(()=>document.documentElement.dataset.theme='light');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Restored workspace fits');await page.screenshot({path:join(output,'workspace-restored-light-'+width+'.png')});
 const startsAt=new Date().toISOString(),liveGame={...game,startsAt,state:'live',detail:'C3 · 04:21'};
 await page.route('**/api/nba/calendar',r=>r.fulfill({json:{...calendar,games:[{...calendar.games[0],startsAt,date:new Date(startsAt).toLocaleDateString('en-CA',{timeZone:'America/New_York'}),status:2}]}}));
 await page.route('**/api/nba/live',r=>r.fulfill({json:{provider:'ESPN',status:'stale',fetchedAt:new Date().toISOString(),checkedAt:new Date().toISOString(),games:[liveGame]}}));
 await page.evaluate(()=>sessionStorage.removeItem('pm:read:v6:/api/nba/calendar'));await page.goto(origin+'/');const scoreboard=page.getByRole('region',{name:'Marcador de la jornada',exact:true});await scoreboard.getByText('Lectura atrasada',{exact:true}).waitFor();assert.equal(await scoreboard.locator('[data-live=true]').count(),0,'A stale feed cannot claim to be live');const singleMatch=page.getByRole('region',{name:'Partidos de la jornada NBA',exact:true}).getByRole('link').last();assert.equal(await singleMatch.evaluate(e=>e.getBoundingClientRect().width>=e.parentElement.getBoundingClientRect().width-2),true,'A single match fills its schedule row');
 await verifyLandingRotation({page,width,origin,output});
 console.log('✓ Landing '+width+': cover, responsive layout, truthful examples, chart details, menu, FAQ, real routes, plans and separate workspace');
}
