import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,dataset,player} from './browser-fixtures.mjs';
import {integralCommunityFixture,communityReviewData} from './integral-community-fixture.mjs';
import {verifyDesignPolish} from './verify-design-polish.mjs';
import {verifyComparisonSelection} from './verify-comparison-selection.mjs';
import {verifyCatalogDistribution} from './verify-catalog-distribution.mjs';
let fixture;
export async function verifyIntegralDesign({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);await page.setViewportSize({width,height:960});
 const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 await page.goto(origin+'/?view=markets&snapshot=1');await page.getByRole('group',{name:'Vista de resultados'}).waitFor();
 if(width>=761){await page.getByRole('button',{name:'Tabla',exact:true}).click();await page.locator('.catalog-data-table').waitFor();assert.equal(await page.locator('.catalog-table-photo').count(),1);await page.locator('.catalog-data-table').screenshot({path:join(output,'integral-catalog-'+width+'.png')});await page.locator('.catalog-table-player').first().click();}
 else await page.locator('.catalog-name-button').first().click();
 await page.locator('.editorial-player').waitFor();assert.equal(await page.locator('body').getAttribute('data-design'),'studio');
 assert.deepEqual(await page.locator('.profile-analysis-main [id^="perfil-"]').evaluateAll(nodes=>nodes.map(node=>node.id)),['perfil-tendencia','perfil-muestras','perfil-investigar','perfil-cronologia','perfil-tiro','perfil-partidos']);
 assert.equal(await fits(),true);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:join(output,'integral-player-'+width+'.png')});
 await page.route('**/api/v1/teams/**',r=>r.fulfill({json:{...dataset,teamGames:[{id:player.games[0].gameId,date:player.games[0].date,away:'LAL',home:'BOS',awayScore:36,homeScore:24}]}}));await page.goto(origin+'/equipos/LAL');await page.locator('.team-overview').waitFor();await page.locator('.team-leader-card .catalog-table-photo').first().waitFor();if(width>=761)await page.locator('.team-box-score .catalog-table-photo').waitFor();assert.match(await page.locator('.team-overview-facts').innerText(),/1 V · 0 D/);const distribution=page.getByRole('group',{name:'Estadística de distribución'});await distribution.getByRole('button',{name:'REB',exact:true}).click();assert.equal(await distribution.getByRole('button',{name:'REB',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await fits(),true);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:join(output,'integral-team-'+width+'.png')});
 const teamTabs=page.getByRole('group',{name:'Equipo del box score'});if(await teamTabs.isVisible())assert.equal(await teamTabs.locator('button>span').evaluateAll(nodes=>nodes.every(e=>{const text=e.getBoundingClientRect(),button=e.closest('button').getBoundingClientRect();return text.left>=button.left-1&&text.right<=button.right+1;})),true,'Team tab labels stay inside their buttons');

 await page.goto(origin+'/login');await page.getByRole('heading',{name:'Bienvenido a Statlane'}).waitFor();assert.equal(await fits(),true);await page.screenshot({path:join(output,'integral-login-'+width+'.png'),fullPage:true});
 fixture??=await integralCommunityFixture();await page.route('**/__integral-community-review',r=>r.fulfill({contentType:'text/html',body:fixture}));await page.route('**/api/community**',r=>{const url=new URL(r.request().url());return r.fulfill({json:{...communityReviewData,profile:url.searchParams.get('view')==='profile'?communityReviewData.me:undefined}});});
 await page.goto(origin+'/__integral-community-review');await page.getByText(communityReviewData.entries[0].body,{exact:true}).waitFor();assert.equal(await fits(),true);await page.screenshot({path:join(output,'integral-community-'+width+'.png')});
 await page.getByRole('button',{name:'Mi perfil',exact:true}).click();await page.getByRole('button',{name:'Editar perfil',exact:true}).waitFor();assert.equal(await fits(),true);await page.screenshot({path:join(output,'integral-social-profile-'+width+'.png')});
 await page.getByRole('button',{name:'Editar perfil',exact:true}).click();const dialog=page.locator('dialog[open]');await dialog.waitFor();assert.equal(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}),true);await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Chat',exact:true}).click();const channels=page.getByRole('group',{name:'Canales de la comunidad'});await channels.waitFor();await channels.getByRole('button',{name:'# nba',exact:true}).click();await page.getByRole('log',{name:'Chat nba'}).waitFor();assert.equal(await fits(),true);await page.screenshot({path:join(output,'integral-community-chat-'+width+'.png')});
 await page.evaluate(()=>document.documentElement.dataset.theme='light');assert.equal(await fits(),true);await page.screenshot({path:join(output,'integral-social-light-'+width+'.png')});
 await verifyDesignPolish({page,width,origin,output});
 await verifyComparisonSelection({page,width,origin,output});
 await verifyCatalogDistribution({page,width,origin,output});
 console.log('✓ Integral design '+width+': table/card navigation, portrait, preserved analysis sections, access, community, profile editor, light/dark and viewport bounds');
}
