import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData} from './browser-fixtures.mjs';
export async function verifyDesignCraft({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(origin+'/');await page.locator('[data-landing-content]').waitFor();await page.evaluate(()=>document.fonts.ready);
 assert.deepEqual(await page.locator('[data-landing-content]>section').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-labelledby'))),['arena-title','landing-distribution','landing-live','landing-community','landing-plans','landing-faq']);
 const plans=page.locator('section[aria-labelledby="landing-plans"]');await plans.scrollIntoViewIfNeeded();const action=plans.getByRole('link').first();await action.focus();
 assert.ok(await action.evaluate(e=>e===document.activeElement&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})),'Plan actions remain available to keyboard users');
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await plans.scrollIntoViewIfNeeded();assert.ok(await action.isVisible(),'Returning to a section never leaves its actions hidden');
 for(const theme of ['dark','light']){const label=theme==='dark'?'Activar modo oscuro':'Activar modo claro';if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:label,exact:true}).click();await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(400);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:join(output,'craft-landing-'+theme+'-'+width+'.png')});}
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(origin+'/');await page.locator('[data-hero-portraits] img').first().waitFor();assert.ok(await page.locator('[data-hero-portraits] img').evaluateAll(nodes=>nodes.every(e=>getComputedStyle(e).transitionDuration.split(',').every(duration=>parseFloat(duration)===0))),'Portrait transitions respect reduced motion');
 const snow=page.locator('.holiday-snowfield:visible').first();await snow.waitFor();assert.equal(await snow.evaluate(e=>getComputedStyle(e).pointerEvents),'none','Snow never intercepts the interface');
 const plain=await page.context().browser().newContext({viewport:{width,height:960},javaScriptEnabled:false});try{const noScript=await plain.newPage();await mockBrowserData(noScript);await noScript.goto(origin+'/');await noScript.getByRole('link',{name:'Crear cuenta gratis',exact:true}).waitFor();assert.ok(await noScript.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await plain.close();}
 await page.emulateMedia({reducedMotion:'no-preference'});console.log('PASS Design craft',width,'current sections, keyboard actions, themes, bounds, reduced transitions, non-blocking snow and no-JavaScript access');
}
