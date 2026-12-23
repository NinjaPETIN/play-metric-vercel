import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData} from './browser-fixtures.mjs';

export async function verifyDesignCraft({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(origin+'/');await page.locator('[data-craft-depth]').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 const order=await page.locator('[data-landing-content]>section').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-labelledby')));
 assert.deepEqual(order,['arena-title','landing-distribution','landing-live','landing-community','landing-plans','landing-faq']);
 const plan=page.locator('[data-craft-reveal=surface]').first();
 await plan.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('[data-craft-reveal=surface]')?.getAnimations().some(a=>a.effect?.getTiming().duration===360));
 await plan.getByRole('link').focus();
 assert.equal(await plan.evaluate(e=>e.getAnimations().length),0,'Focusing an action cancels its decorative entry');
 assert.equal(await plan.evaluate(e=>getComputedStyle(e).opacity),'1');
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
 await plan.scrollIntoViewIfNeeded();
 await page.waitForTimeout(120);
 assert.equal(await plan.evaluate(e=>e.getAnimations().length),0,'Scrolling back never replays the entry');
 for(const theme of ['dark','light']){
  const label=theme==='dark'?'Activar modo oscuro':'Activar modo claro';
  if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:label,exact:true}).click();
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:join(output,'craft-landing-'+theme+'-'+width+'.png')});
 }
 await page.evaluate(()=>scrollTo({top:190,behavior:'instant'}));
 await page.waitForTimeout(100);
 const depth=await page.locator('[data-craft-depth]').evaluate(e=>e.style.getPropertyValue('--craft-depth'));
 if(width>=1101)assert.ok(parseFloat(depth)>0,'Desktop scroll moves only the decorative court motif');
 else assert.equal(depth,'','Touch layouts never use parallax');
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(origin+'/');
 await page.locator('[data-craft-reveal=surface]').first().scrollIntoViewIfNeeded();
 assert.equal(await page.locator('[data-craft-reveal]').evaluateAll(nodes=>nodes.flatMap(n=>n.getAnimations()).length),0);
 assert.equal(await page.locator('[data-craft-depth]').evaluate(e=>e.style.getPropertyValue('--craft-depth')),'');
 assert.ok(await page.locator('.holiday-particle').count()>0,'Seasonal snow remains available with its own gentler motion');
 const plain=await page.context().browser().newContext({viewport:{width,height:960},javaScriptEnabled:false});
 try{
  const noScript=await plain.newPage();await mockBrowserData(noScript);await noScript.goto(origin+'/');
  await noScript.getByRole('link',{name:'Crear cuenta gratis',exact:true}).waitFor();
  assert.equal(await noScript.locator('[data-craft-reveal]').evaluateAll(nodes=>nodes.every(e=>getComputedStyle(e).opacity==='1')),true,'Content remains visible without animation code');
  assert.equal(await noScript.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }finally{await plain.close();}
 await page.emulateMedia({reducedMotion:'no-preference'});
 console.log('PASS Design craft',width,'progressive reveal, focus cancellation, once-only scroll, themes, bounds, desktop depth, reduced motion, snow and no-JavaScript visibility');
}
