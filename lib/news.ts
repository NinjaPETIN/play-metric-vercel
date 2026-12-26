// Publisher/CDN images load directly in the browser; the server never fetches article URLs.
export const newsImageHosts=['cdn.nba.com','a.espncdn.com','phantom-marca.unidadeditorial.es','img.asmedia.epimg.net','imagenes.elpais.com','static.eldiario.es','www.infobae.com','images.nbcsports.com','www.si.com','sportshub.cbsistatic.com','dims.apnews.com'];
export function newsImageUrl(value:unknown):string|undefined{
 if(typeof value!=='string'||value.length>2000)return;
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port||!newsImageHosts.includes(u.hostname.toLowerCase()))return;return u.toString();}catch{return;}
}
export type NewsProvider='GDELT'|'Currents';
export type NewsCategory='availability'|'rotation'|'roster'|'general';
export type NewsArticle={id:string;title:string;url:string;source:string;indexedAt:string;publishedAt?:string;imageUrl?:string;language:string;category:NewsCategory;playerIds:string[]};
export type NewsFeed={articles:NewsArticle[];fetchedAt:string|null;checkedAt:string|null;status:'ready'|'stale'|'unavailable';provider:NewsProvider;lastAttempt:'ready'|'failed'|null};
export const newsSources=['nba.com','espn.com','espndeportes.espn.com','cbssports.com','apnews.com','sportingnews.com','as.com','marca.com','infobae.com','eldiario.es','espn.com.ar','espn.com.mx','nbcsports.com','si.com','reuters.com'];
export function newsSource(url:string){try{const u=new URL(url),host=u.hostname.toLowerCase().replace(/^www\./,'');if(u.protocol!=='https:'||u.username||u.password||u.port)return null;return newsSources.find(d=>host===d||host.endsWith('.'+d))?host:null;}catch{return null;}}
const words=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const otherSports=/\b(nfl|mlb|nhl|f ?1|formula ?(?:1|uno|one)|futbol|football|soccer|beisbol|baseball|hockey|tenis|tennis|rugby|cricket|nascar|moto ?gp|ufc|mma|fifa|champions league|premier league|super bowl|superbowl)\b/;
const otherBasketball=/\b(wnba|ncaa|fiba|euroleague|euroliga|eurobasket|acb|liga endesa|nbl|g league|gleague|summer league|copa del mundo|world cup|juegos olimpicos|olympics)\b/;
const personalLife=/\b(boda|casamiento|noviazgo|nueva pareja|ex pareja|su pareja|separacion|divorcio|vida amorosa|se casa|wedding|engagement|divorce|girlfriend|boyfriend|dating)\b/;
const clearNbaTeam=/\b(lakers|celtics|knicks|76ers|sixers|nuggets|mavericks|timberwolves|cavaliers|clippers|grizzlies|pelicans|pistons|pacers|raptors|trail blazers|golden state warriors|san antonio spurs|miami heat|brooklyn nets|chicago bulls|oklahoma city thunder|atlanta hawks|sacramento kings|orlando magic|houston rockets|phoenix suns|utah jazz|washington wizards|charlotte hornets|milwaukee bucks)\b/;
const basketballContext=/\b(points|assists|rebounds|triples|puntos|asistencias|rebotes|playoffs|finales|finals|draft|basketball|baloncesto|basquet|basquetbol|roster|plantilla|plantillas|rotation|rotacion|rotaciones|calendario|schedule|jornada|partidos|games|alineacion|alineaciones|equipos|disponibilidad|lesion|lesiones|injury|injuries|estadisticas|stats|cruces|temporada|season)\b/;
/** A headline must be about the NBA, not a multi-sport roundup that mentions it. */
export function isNbaArticle(article:Pick<NewsArticle,'title'|'url'|'playerIds'>):boolean{
 if(typeof article.title!=='string'||typeof article.url!=='string'||!newsSource(article.url))return false;
 const title=words(article.title),nbaMatch=/\b(nba|national basketball association)\b/.exec(title),nba=!!nbaMatch;
 if(otherSports.test(title)||personalLife.test(title))return false;
 // Draft and transfer coverage can discuss where a future NBA player comes from.
 const otherLeague=otherBasketball.exec(title);
 const nbaTransition=nbaMatch&&(!otherLeague||nbaMatch.index<otherLeague.index)&&/\b(draft|ficha|fichaje|firma|contrato|traspaso|salto|rumbo|regresa|vuelve|signed|signs|joins|returns|nba bound)\b/.test(title);
 if(otherLeague&&!nbaTransition)return false;
 if(nba||clearNbaTeam.test(title)||Array.isArray(article.playerIds)&&article.playerIds.length>0)return true;
 const url=new URL(article.url),nbaSection=/(?:^|\/)nba(?:\/|[-_]|$)/i.test(url.pathname);
 const official=url.hostname==='nba.com'||url.hostname.endsWith('.nba.com');
 return nbaSection||official&&basketballContext.test(title);
}
export function distinctNewsStories(articles: NewsArticle[]) {
 const seen = new Set<string>();
 return articles.filter(article => {
  const title = words(article.title);
  const opening = title.split(' ').slice(0, 7).join(' ');
  const key = article.source + ':' + (opening.length >= 28 ? opening : title);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
 });
}
export function newsCategory(title:string):NewsCategory{const t=words(title);if(/\b(injury|injuries|injured|questionable|ruled out|lesion|lesiones|lesionado|baja medica)\b/.test(t))return 'availability';if(/\b(trade|traded|signs|signed|waived|traspaso|fichaje|contrato|plantilla)\b/.test(t))return 'roster';if(/\b(rotation|starter|starting|minutes|bench|rotacion|titular|minutos|suplente)\b/.test(t))return 'rotation';return 'general';}
export function normalizeNews(input:unknown,directory:Array<{id:string;name:string}>,now=Date.now()):NewsArticle[]{
 if(!input||typeof input!=='object'||!Array.isArray((input as {articles?:unknown}).articles))throw Error('Respuesta de noticias no válida');
 const seen=new Set<string>(),titles=new Set<string>(),out:NewsArticle[]=[];
 const identities=new Map<string,string[]>();for(const p of directory){const name=words(p.name);identities.set(name,[...(identities.get(name)??[]),p.id]);}
 for(const raw of (input as {articles:unknown[]}).articles.slice(0,100)){
  if(!raw||typeof raw!=='object')continue;const r=raw as Record<string,unknown>;
  if(typeof r.url!=='string'||r.url.length>2000||typeof r.title!=='string'||r.title.length>1000||typeof r.seendate!=='string')continue;
  const source=newsSource(r.url),match=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(r.seendate);if(!source||!match)continue;
  const indexedAt=`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`,date=Date.parse(indexedAt);if(!Number.isFinite(date)||date>now+300_000||date<now-7*86400_000)continue;
  const publishedAt=typeof r.publishedAt==='string'?r.publishedAt:undefined;if(publishedAt&&(!Number.isFinite(Date.parse(publishedAt))||Date.parse(publishedAt)>now+300_000||Date.parse(publishedAt)<now-7*86400_000))continue;
  const title=r.title.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim().slice(0,240);if(title.length<12)continue;
  const normalized=' '+words(title)+' ',playerIds=[...identities].filter(([name,ids])=>ids.length===1&&normalized.includes(' '+name+' ')).map(([,ids])=>ids[0]);
  if(!isNbaArticle({title,url:r.url,playerIds}))continue;
  const u=new URL(r.url);u.hash='';for(const key of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(key))u.searchParams.delete(key);
  const url=u.toString(),titleKey=words(title);if(seen.has(url)||titles.has(titleKey))continue;seen.add(url);titles.add(titleKey);
  out.push({id:url,title,url,source,indexedAt,...(newsImageUrl(r.image)?{imageUrl:newsImageUrl(r.image)}:{}),...(publishedAt?{publishedAt}:{}),language:typeof r.language==='string'?r.language.slice(0,30):'',category:newsCategory(title),playerIds});
 }
 return out.sort((a,b)=>(b.publishedAt??b.indexedAt).localeCompare(a.publishedAt??a.indexedAt)).slice(0,60);
}
export function newsFeedStatus(feed:{fetchedAt:string|null;lastAttempt:'ready'|'failed'|null},now=Date.now()):NewsFeed['status']{const at=feed.fetchedAt?Date.parse(feed.fetchedAt):NaN;return !Number.isFinite(at)?'unavailable':feed.lastAttempt==='failed'||now-at>60*60_000||at>now+300_000?'stale':'ready';}
