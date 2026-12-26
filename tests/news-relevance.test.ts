import test from 'node:test';
import assert from 'node:assert/strict';
import {isNbaArticle,normalizeNews,type NewsArticle} from '../lib/news';
import {database,databaseClient} from '../lib/database-env';
import {readNews} from '../lib/news-store';
process.env.TURSO_DATABASE_URL='file::memory:';

const item=(title:string,url='https://www.infobae.com/deportes/example',playerIds:string[]=[])=>({title,url,playerIds});
test('NBA relevance excludes mixed-sport roundups and other basketball competitions without dropping NBA transfers',()=>{
 for(const article of [
  item('NBA: Wembanyama gana su partido de Navidad en Nueva York'),
  item('Los Lakers preparan su rotación para la próxima jornada'),
  item('Golden State Warriors suma una nueva victoria'),
  item('Victor Wembanyama estará disponible para el próximo partido',undefined,['1641705']),
  item('Curry se recupera para el próximo encuentro','https://www.espn.com/nba/story/curry'),
  item('El calendario de los próximos partidos','https://www.nba.com/news/schedule'),
  item('Draft NBA: las principales promesas de la NCAA'),
  item('La NBA ficha a una estrella de la Euroliga'),
 ])assert.equal(isNbaArticle(article),true,article.title);
 for(const article of [
  item('Mundial, F1, NBA y NFL: 2026, el año en que México dominó los eventos deportivos de élite'),
  item('Fórmula 1, NBA y NFL: la agenda deportiva del fin de semana'),
  item('Fórmula1 y NBA: la agenda deportiva del fin de semana'),
  item('LeBron James elige al mejor quarterback de la NFL',undefined,['2544']),
  item('El compromiso de la hija de Michael Jordan con su nueva pareja tras su separación de un ex jugador de la NBA'),
  item('NBA: la boda de una estrella de los Lakers'),
  item('LeBron James shares wedding photos','https://www.espn.com/nba/story/personal', ['2544']),
  item('La NBA y la WNBA anuncian sus calendarios'),
  item('WNBA: firma a una exestrella de la NBA'),
  item('Los resultados de la Summer League NBA'),
  item('Los resultados de la Euroliga de baloncesto'),
  item('Las figuras de la Liga Endesa y la ACB'),
  item('NCAA basketball: the best games of the week'),
  item('FIBA World Cup: la final del Mundial de baloncesto'),
  item('Magic presenta una nueva atracción en su parque'),
  item('Jazz: los artistas del festival de esta semana'),
  item('James has news','https://www.nba.com/news/ambiguous'),
  item('NBA: una nueva noticia','https://nba.com.evil.test/news'),
 ])assert.equal(isNbaArticle(article),false,article.title);
});

test('normalization applies the NBA-only policy before ingesting provider headlines',()=>{
 const now=Date.parse('2026-12-26T12:00:00Z');
 const raw=['NBA: LeBron y Bronny protagonizan un duelo histórico','Mundial, F1, NBA y NFL: el resumen deportivo','Euroliga: los resultados de la jornada'].map((title,i)=>({title,url:'https://www.infobae.com/deportes/'+i,seendate:'20261226T110000Z'}));
 const news=normalizeNews({articles:raw},[],now);
 assert.equal(news.length,1);assert.equal(news[0].title,raw[0].title);
});

test('cached mixed-sport stories are removed on read without spending provider quota or faking an update',async()=>{
 await database.prepare('CREATE TABLE provider_cache(key TEXT PRIMARY KEY,payload TEXT NOT NULL,expires_at TEXT NOT NULL)').run();
 const at=new Date().toISOString(),next=new Date(Date.now()+15*60_000).toISOString(),original=globalThis.fetch;
 const articles=['NBA: los Lakers preparan sus próximos partidos','Mundial, F1, NBA y NFL: el resumen del año'].map((title,i)=>({id:String(i),title,url:'https://www.infobae.com/deportes/cache-'+i,source:'infobae.com',indexedAt:at,language:'es',category:'general',playerIds:[]} as NewsArticle));
 try{
  await database.prepare('insert into provider_cache values(?,?,?)').bind('pm:news:v1',JSON.stringify({articles,fetchedAt:at,checkedAt:at,nextRefreshAt:next,lastAttempt:'ready',provider:'GDELT',configuredProvider:'GDELT'}),next).run();
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('The cached read must not contact a provider');};
  const feed=await readNews();assert.equal(calls,0);assert.deepEqual(feed.articles.map(a=>a.id),['0']);assert.equal(feed.fetchedAt,at);assert.equal(feed.checkedAt,at);assert.equal(feed.status,'ready');
  const saved=await database.prepare('select payload from provider_cache where key=?').bind('pm:news:v1').first<{payload:string}>();
  assert.deepEqual(JSON.parse(saved!.payload).articles.map((a:NewsArticle)=>a.id),['0']);
 }finally{globalThis.fetch=original;databaseClient().close();}
});
