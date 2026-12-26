import assert from 'node:assert/strict';
import {join} from 'node:path';

// Exercise the real component roots, not a surrogate .app wrapper.
export async function verifyVisualRegressions({page,width,origin,output}){
 await page.goto(origin+'/mesa?players=2544');
 await page.getByRole('group',{name:'Resultados por partido',exact:true}).waitFor();
 const trigger=page.getByRole('button',{name:'Agregar o quitar jugadores',exact:true});
 await trigger.click();
 const picker=page.getByRole('dialog',{name:'Elegir jugadores de la mesa',exact:true});
 await picker.waitFor();
 const portraits=picker.locator('.catalog-table-photo');
 await portraits.first().waitFor();
 for(const portrait of await portraits.all()){
  assert.equal(await portrait.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=32&&r.width<=48&&r.height>=36&&r.height<=56;}),true,'Picker portraits keep avatar dimensions');
 }
 const image=portraits.first().locator('img');await image.waitFor();
 assert.equal(await image.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),s=getComputedStyle(e);return Math.abs(r.width-p.width)<2&&Math.abs(r.height-p.height)<2&&s.objectFit==='cover';}),true,'The portrait fills its frame instead of showing a narrow strip');
 assert.equal(await picker.evaluate(e=>e.getBoundingClientRect().width<=innerWidth-20),true);
 await picker.screenshot({path:join(output,'fixed-player-picker-'+width+'.png')});
 await page.keyboard.press('Escape');assert.equal(await picker.isVisible(),false);

 const brokenPortrait=/\/api\/nba\/headshot\/2544\?size=large$/;
 await page.route(brokenPortrait,route=>route.fulfill({status:404,body:''}));
 await page.reload();
 const mainPhoto=page.getByRole('region',{name:'Análisis del jugador',exact:true}).locator('.catalog-photo');
 await mainPhoto.locator(':scope>span').waitFor();
 await page.waitForFunction(()=>document.querySelector('[aria-label="Análisis del jugador"] .catalog-photo')?.getAttribute('data-image-state')==='failed');
 await page.getByRole('button',{name:'Agregar o quitar jugadores',exact:true}).click();
 await page.getByRole('dialog',{name:'Elegir jugadores de la mesa',exact:true}).getByRole('button',{name:/Stephen Curry/}).click();
 await page.getByRole('heading',{name:'Stephen Curry',exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('[aria-label="Análisis del jugador"] .catalog-photo')?.getAttribute('data-image-state')==='loaded');
 assert.match(await mainPhoto.locator('img').getAttribute('src'),/201939/,'A different player recovers from an earlier failed photo');
 await page.unroute(brokenPortrait);

 let failed=false,expanded=false;
 const at=new Date().toISOString(),imageUrl='https://a.espncdn.com/visual-regression-large.png';
 await page.route(imageUrl,route=>failed?route.fulfill({status:404,body:''}):route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="4000"><rect width="6000" height="4000" fill="#315a46"/><circle cx="3000" cy="2000" r="1200" fill="#61d7b4"/></svg>'}));
 const articles=()=>[
  ...Array.from({length:6},(_,i)=>({id:'visual-'+i,title:'NBA: '+['El calendario de la jornada y los próximos partidos','Una nueva rotación para el cierre del encuentro','Actualización de disponibilidad para la próxima jornada','La previa de los próximos cruces de la liga','Los equipos preparan sus alineaciones','Las estadísticas de la semana'][i],url:'https://www.nba.com/news/visual-'+i,source:'nba.com',language:'es',category:i===2?'availability':'general',indexedAt:at,playerIds:[],...(i%3!==1?{imageUrl:imageUrl+(expanded?'?second=1':'')}:{} )})),
  ...['Mundial, F1, NBA y NFL: el resumen deportivo','WNBA: las novedades del calendario','Euroliga: la jornada de baloncesto'].map((title,i)=>({id:'off-topic-'+i,title,url:'https://www.infobae.com/deportes/off-topic-'+i,source:'infobae.com',language:'es',category:'general',indexedAt:at,playerIds:[]})),
 ];
 await page.route('**/api/news',route=>route.fulfill({json:{status:'ready',provider:'GDELT',fetchedAt:at,checkedAt:at,lastAttempt:'ready',articles:articles()}}));
 await page.goto(origin+'/radar');
 const news=page.getByRole('region',{name:'Noticias y contexto',exact:true});await news.locator('.news-story').first().waitFor();
 for(const theme of ['dark','light']){
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.waitForTimeout(250);
  await news.scrollIntoViewIfNeeded();
  for(const media of await news.locator('.news-story-media').all())assert.equal(await media.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('.news-story').getBoundingClientRect();return r.height<=201&&r.width<=p.width&&r.left>=p.left&&r.right<=p.right+1;}),true,'Even oversized provider images stay within the news card');
  for(const title of await news.locator('.news-story-title').all())assert.equal(await title.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('.news-story').getBoundingClientRect();return r.width>60&&r.left>=p.left&&r.right<=p.right+1&&r.bottom<=p.bottom;}),true,'Every headline remains visible inside its card');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await news.screenshot({path:join(output,'fixed-news-'+theme+'-'+width+'.png')});
 }
 await news.getByRole('button',{name:'Ver más noticias',exact:false}).click();assert.equal(await news.locator('.news-story').count(),6);
 assert.doesNotMatch(await news.innerText(),/Mundial|NFL|WNBA|Euroliga/,'Mixed-sport and non-NBA stories never appear, even if an old response contains them');
 await news.getByRole('button',{name:'Lesiones',exact:true}).click();assert.equal(await news.locator('.news-story').count(),1);
 assert.equal(await news.locator('.news-story').evaluate(e=>e.getBoundingClientRect().width>=e.parentElement.clientWidth-2),true,'A single NBA story fills the available news row');
 await news.getByRole('button',{name:'Todas',exact:true}).click();assert.equal(await news.locator('.news-story').count(),3);
 failed=true;expanded=true;await page.route(imageUrl+'?second=1',route=>route.fulfill({status:404,body:''}));
 await news.getByRole('button',{name:'Actualizar noticias',exact:true}).click();await news.locator('[data-image-state=failed]').first().waitFor();
 assert.equal(await news.locator('.news-story-title').count(),3,'An image failure preserves the headlines');
 if(width>=1440||width===390){
  failed=false;expanded=false;
  await page.goto(origin+'/?view=explore&snapshot=1');
  const legacy=page.locator('.news-panel-showcase');await legacy.locator('.news-story').first().waitFor();
  for(const media of await legacy.locator('.news-story-media').all())assert.equal(await media.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('.news-story').getBoundingClientRect();return r.height<=281&&r.right<=p.right+1&&r.left>=p.left;}),true,'The classic dashboard also contains the provider image');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await legacy.screenshot({path:join(output,'fixed-classic-news-'+width+'.png')});
 }
 console.log('PASS visual regressions',width,'picker portraits, oversized and missing news images, bounded headlines, categories, expansion, refresh and both themes');
}
