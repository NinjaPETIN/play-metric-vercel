import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData} from './browser-fixtures.mjs';
import {integralCommunityFixture,communityReviewData} from './integral-community-fixture.mjs';
let fixture;
export async function verifySecondaryWorkspaces({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);fixture??=await integralCommunityFixture();
 await page.route('**/__secondary-community-review',route=>route.fulfill({contentType:'text/html',body:fixture}));
 await page.route('**/api/community**',route=>{const url=new URL(route.request().url());return route.fulfill({json:{...communityReviewData,profile:url.searchParams.get('view')==='profile'?communityReviewData.me:undefined}});});
 await page.goto(origin+'/__secondary-community-review');await page.getByText(communityReviewData.entries[0].body,{exact:true}).waitFor();assert.ok(await page.locator('[data-product-header]').evaluate(e=>{const r=e.getBoundingClientRect(),main=document.querySelector('[data-social-workspace]>main')?.getBoundingClientRect();return r.x>=-1&&r.right<=innerWidth+1&&!!main&&main.top>=r.bottom-1;}),'Community header and feed occupy separate rows and fit the viewport');
 if(width>760&&width<=1100)assert.ok(await page.getByRole('navigation',{name:'Navegación de la comunidad'}).getByRole('button').evaluateAll(buttons=>buttons.every(button=>[...button.querySelectorAll('span')].every(label=>label.getBoundingClientRect().right<=button.getBoundingClientRect().right+1))),'Community navigation labels fit their rail without clipping');
 for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:join(output,'community-'+theme+'-'+width+'.png')});}
 await page.getByRole('button',{name:'Mi perfil',exact:true}).click();await page.getByRole('button',{name:'Editar perfil',exact:true}).waitFor();
 for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:join(output,'profile-'+theme+'-'+width+'.png')});}
 await page.getByRole('button',{name:'Editar perfil',exact:true}).click();const dialog=page.locator('dialog[open]');await dialog.waitFor();assert.ok(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}));await page.keyboard.press('Escape');await page.getByRole('button',{name:'Chat',exact:true}).click();const channels=page.getByRole('group',{name:'Canales de la comunidad'});await channels.waitFor();await channels.getByRole('button',{name:'# nba',exact:true}).click();await page.getByRole('log',{name:'Chat nba'}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('PASS secondary workspaces',width,'community, social profile, editor and chat in both themes');
}
