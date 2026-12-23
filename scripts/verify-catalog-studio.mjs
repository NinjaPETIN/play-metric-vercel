import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mockBrowserData,player,dataset} from './browser-fixtures.mjs';
import {defaultCatalogOptions,summarizeCatalogPlayer} from '../lib/catalog-summary.ts';

export async function verifyCatalogStudio(args){
 const {width,output}=args,context=await args.page.context().browser().newContext({viewport:{width,height:960},isMobile:width<761,hasTouch:width<761}),page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{await verifyIsolatedCatalog({...args,page});assert.deepEqual(errors,[]);}
 catch(error){await page.screenshot({path:join(output,'catalog-studio-failure-'+width+'.png'),fullPage:true}).catch(()=>{});throw error;}
 finally{await context.close();}
}

async function verifyIsolatedCatalog({page,width,origin,output}){
 await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);
 const players=['LeBron James','Shai Gilgeous-Alexander','Giannis Antetokounmpo'].map((name,i)=>({...player,id:String(2544+i),name,games:player.games.map(g=>({...g,team:'POR',opponent:'MIN'}))}));
 const teamGames=players[0].games.map(g=>({id:g.gameId,date:g.date,home:g.home?'POR':'MIN',away:g.home?'MIN':'POR',homeScore:118,awayScore:111}));
 await page.route('**/api/v1/players?**',route=>{const q=new URL(route.request().url()).searchParams,options={...defaultCatalogOptions,market:q.get('stat')??'all',last:Number(q.get('last')??10),venue:q.get('venue')??'all',opponent:q.get('opponent')??'all',minutes:Number(q.get('minutes')??0),side:q.get('side')??'over'};return route.fulfill({json:{...dataset,players:players.map(p=>({...p,catalogStats:summarizeCatalogPlayer(p,options)})),pagination:{page:1,pages:1,total:3,limit:100}}});});
 await page.route('**/api/v1/players/*?**',route=>route.fulfill({json:{...dataset,players,teamGames}}));
 await page.goto(origin+'/?view=markets&snapshot=1');await page.locator('.bosque-research').waitFor();
 if(width>=761)await page.getByRole('button',{name:'Tarjetas',exact:true}).click();
 const cards=page.locator('.catalog-player-card'),card=cards.first();await card.waitFor();await page.evaluate(()=>document.fonts.ready);
 assert.equal(await cards.count(),3);
 for(const theme of ['dark','light']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  await card.scrollIntoViewIfNeeded();await page.waitForTimeout(250);
  const measure=()=>page.evaluate(()=>({height:document.documentElement.scrollHeight,scroll:scrollY,cards:[...document.querySelectorAll('.catalog-player-card')].map(e=>{const r=e.getBoundingClientRect();return {top:r.top+scrollY,height:r.height};}),workbench:document.querySelector('.bosque-research').getBoundingClientRect().height}));
  const before=await measure(),bars=card.locator('.catalog-chart-canvas g[role=button]');
  if(width<761)await bars.nth(2).tap();else await bars.nth(2).hover();
  await card.locator('.catalog-game-tooltip time').waitFor();
  await card.locator('.catalog-game-tooltip').getByText('Resultado:',{exact:false}).waitFor();
  const after=await measure();assert.ok(Math.abs(before.height-after.height)<=1,'Inspecting a game preserves document height');assert.ok(Math.abs(before.workbench-after.workbench)<=1,'Shared selection cannot resize the workbench');
  for(let i=0;i<before.cards.length;i++){assert.ok(Math.abs(before.cards[i].top-after.cards[i].top)<=1,'Cards keep their positions');assert.ok(Math.abs(before.cards[i].height-after.cards[i].height)<=1,'Cards keep their heights');}
  assert.ok(Math.abs(before.scroll-after.scroll)<=1,'Hover/touch never jumps the page');
  assert.equal(await card.evaluate(e=>{const plot=e.querySelector('.catalog-chart-canvas').getBoundingClientRect(),slot=e.querySelector('.catalog-detail-slot').getBoundingClientRect(),average=e.querySelector('.catalog-average-cell').getBoundingClientRect(),tip=e.querySelector('.catalog-game-tooltip').getBoundingClientRect();return slot.top>=plot.bottom&&slot.bottom<=average.top&&tip.left>=slot.left&&tip.right<=slot.right&&tip.bottom<=slot.bottom+1;}),true,'Match details fit between the plot and average');
  assert.equal(await card.locator('.catalog-chart-canvas svg').evaluate(e=>Math.abs(e.viewBox.baseVal.width-e.getBoundingClientRect().width)<3),true,'Chart uses native measured dimensions');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await card.screenshot({path:join(output,'catalog-studio-'+theme+'-'+width+'.png')});
  await card.getByRole('button',{name:'Cerrar detalle del partido',exact:true}).click();await card.locator('.catalog-quick-windows').waitFor();
  await bars.last().focus();await page.keyboard.press('ArrowLeft');await card.locator('.catalog-game-tooltip time').waitFor();assert.equal(await bars.nth(8).evaluate(e=>e===document.activeElement),true);await page.keyboard.press('Escape');await card.locator('.catalog-quick-windows').waitFor();
 }
 await page.locator('.bosque-workbench').screenshot({path:join(output,'catalog-workbench-'+width+'.png')});
 await page.route('**/api/v1/players/*?**',route=>route.fulfill({status:401,json:{error:'Ingresá para consultar el historial'}}));
 await page.reload();await card.waitFor();await card.scrollIntoViewIfNeeded();
 const beforeError=await card.boundingBox();
 if(width<761)await card.locator('.catalog-chart-canvas g[role=button]').first().tap();else await card.locator('.catalog-chart-canvas g[role=button]').first().hover();
 await card.getByRole('link',{name:'Ingresar o crear cuenta'}).waitFor();
 assert.ok(Math.abs((await card.boundingBox()).height-beforeError.height)<=1,'An unavailable history keeps the same card size');
 await card.getByRole('button',{name:'Cerrar detalle del partido',exact:true}).click();
 let withImage=false;
 const at=new Date().toISOString(),titles=['La jornada NBA reúne a los equipos de ambas conferencias en una nueva noche de partidos','Los equipos preparan sus rotaciones para el próximo encuentro de la temporada','El calendario de la semana y los próximos cruces de la liga'];
 await page.route('**/api/news',route=>route.fulfill({json:{status:'ready',provider:'GDELT',fetchedAt:at,checkedAt:at,lastAttempt:'ready',articles:titles.map((title,i)=>({id:'studio-'+i,title,url:'https://www.nba.com/news/studio-'+i,source:'nba.com',language:'es',category:'general',indexedAt:at,playerIds:[],...(withImage&&i===0?{imageUrl:'https://a.espncdn.com/studio-qa.png'}:{})}))}}));
 await page.route('https://a.espncdn.com/studio-qa.png',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#315a46"/></svg>'}));
 await page.goto(origin+'/?view=explore&snapshot=1');
 const news=page.locator('.news-panel-showcase'),featured=news.locator('.news-story-featured');await featured.waitFor();
 assert.equal(await featured.locator('.news-story-copy').evaluate(e=>{const parent=e.parentElement,s=getComputedStyle(parent),available=parent.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight);return Math.abs(e.getBoundingClientRect().width-available)<3;}),true,'A story without an image uses the full card width');
 withImage=true;await news.getByRole('button',{name:'Actualizar noticias'}).click();await featured.locator('.news-story-media img').waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await news.screenshot({path:join(output,'catalog-news-'+width+'.png')});
 console.log('PASS catalog studio',width,'stable multi-card grid, shared selection, mouse/touch/keyboard, exact game details, native chart scale and both themes');
}
