import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,dataset,player,game,box} from './browser-fixtures.mjs';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../lib/catalog-summary.ts';
export async function verifyBackgroundMatch({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 let failed=false,state='live',detail='C4 · 2:18';
 const match=()=>({...game,state,detail,clock:'2:18'}),plays=Array.from({length:75},(_,i)=>({...box.context.plays[0],id:'background-'+i,text:'LeBron James makes three point jumper',period:4,clock:'2:18',athleteId:'1',team:'LAL',shot:{made:true,value:3},shotLocation:{x:25,y:24}}));
 await page.route('**/api/v1/players**',route=>{const q=new URL(route.request().url()).searchParams,options={...defaultCatalogOptions,market:q.get('stat')??'all',last:Number(q.get('last')??10)};return route.fulfill({json:{...dataset,players:[{...player,catalogStats:summarizeCatalogPlayer(player,options)}],pagination:{page:1,pages:1,total:1,limit:100}}});});
 await page.route('**/api/nba/live',route=>route.fulfill(failed?{status:503,json:{error:'Synthetic connection loss'}}:{json:{provider:'ESPN',status:'ready',games:[match()],fetchedAt:new Date().toISOString(),checkedAt:new Date().toISOString()}}));
 await page.route('**/api/nba/live/'+game.nbaId,route=>route.fulfill({json:{provider:'ESPN',status:'ready',fetchedAt:new Date().toISOString(),data:{...box,game:match(),context:{...box.context,plays}}}}));
 await page.goto(origin+'/?view=markets&snapshot=1');const panel=page.getByRole('complementary',{name:'Ahora en la cancha',exact:true});await panel.locator('.bosque-play-row').first().waitFor();
 assert.equal(await panel.locator('.bosque-play-row').count(),60);const feed=panel.getByRole('region',{name:'Jugada a jugada del partido',exact:true});await feed.evaluate(e=>e.scrollTop=500);await panel.getByRole('button',{name:'Volver a la última jugada ↑',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.bosque-play-list').scrollTop<2);
 failed=true;await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await panel.getByRole('status').filter({hasText:'Reconectando'}).waitFor();assert.equal(await panel.locator('.bosque-play-row').count(),60);assert.equal(await panel.locator('.bosque-shot').count(),0);
 failed=false;detail='Entretiempo';await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await panel.getByRole('status').filter({hasText:'Entretiempo'}).waitFor();
 state='final';detail='Final';await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await panel.getByRole('status').filter({hasText:'Final'}).waitFor();assert.equal(await panel.locator('.bosque-shot').count(),0);
 for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await panel.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await panel.screenshot({path:join(output,'background-match-'+theme+'-'+width+'.png')});}
 console.log('PASS background match',width,'history return, retained feed during connection loss, halftime, final state and both themes');
}
