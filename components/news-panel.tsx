'use client';
import NextImage from 'next/image';
import {useEffect,useState} from 'react';
import {ExternalLink,Newspaper,RefreshCw} from 'lucide-react';
import {distinctNewsStories,isNbaArticle,newsImageUrl,type NewsArticle,type NewsCategory,type NewsFeed} from '../lib/news';
import './news-panel.css';
import styles from './news-panel.module.css';
const categories:Record<NewsCategory,string>={general:'NBA',availability:'Disponibilidad',rotation:'Rotación',roster:'Plantillas'};
const date=(s:string)=>new Date(s).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
export default function NewsPanel({playerId,expanded=false,layout='compact'}:{playerId?:string;expanded?:boolean;layout?:'compact'|'showcase'}){
 const [stored,setStored]=useState<{playerId?:string;feed:NewsFeed}|null>(null),[fetching,setBusy]=useState(true),[category,setCategory]=useState<NewsCategory|'all'>('all'),[reload,setReload]=useState(0),[more,setMore]=useState(false);
 const feed=stored?.playerId===playerId?stored?.feed??null:null,busy=fetching||(stored!==null&&stored.playerId!==playerId);
 useEffect(()=>{const c=new AbortController();fetch('/api/news'+(playerId?'?player='+encodeURIComponent(playerId):''),{signal:c.signal,cache:'no-store'}).then(r=>r.json() as Promise<NewsFeed>).then(d=>{if(!Array.isArray(d.articles))throw Error('Índice no válido');if(!c.signal.aborted)setStored(previous=>d.status==='unavailable'&&previous&&previous.playerId===playerId&&previous.feed.articles.length?{playerId,feed:{...previous.feed,status:'stale',lastAttempt:'failed'}}:{playerId,feed:d});}).catch(()=>{if(!c.signal.aborted)setStored(previous=>previous&&previous.playerId===playerId&&previous.feed.articles.length?{playerId,feed:{...previous.feed,status:'stale',lastAttempt:'failed'}}:{playerId,feed:{articles:[],fetchedAt:null,checkedAt:null,status:'unavailable',provider:'GDELT',lastAttempt:'failed'}});}).finally(()=>{if(!c.signal.aborted)setBusy(false);});return()=>c.abort();},[playerId,reload]);
 const articles=distinctNewsStories((feed?.articles??[]).filter(a=>isNbaArticle(a)&&(category==='all'||a.category===category)));
 return <section data-seasonal-frost={layout==='showcase'||undefined} id="news-context" className={styles.panel+' card catalog-radar news-panel news-panel-'+layout} aria-label="Noticias y contexto">
  <header className="news-heading"><div><span className="news-eyebrow">EL CONTEXTO TAMBIÉN CUENTA</span><h2><Newspaper size={21} aria-hidden="true"/>Noticias y contexto</h2><p>{playerId?'Lo último sobre este jugador.':'Las historias que acompañan a la jornada NBA.'}</p></div><button className="news-refresh" aria-label="Actualizar noticias" disabled={busy} onClick={()=>{setBusy(true);setReload(n=>n+1);}}><RefreshCw size={16} aria-hidden="true"/><span>{busy?'Actualizando…':'Actualizar'}</span></button></header>
  <div className="news-tabs" role="group" aria-label="Categorías de noticias">{(['all','availability','rotation','roster'] as const).map(c=><button key={c} aria-pressed={category===c} className={category===c?'selected':''} onClick={()=>{setCategory(c);setMore(false);}}>{c==='all'?'Todas':c==='availability'?'Lesiones':categories[c]}</button>)}</div>
  <div className="news-feed" aria-live="polite" aria-busy={busy}>
   {feed?.status==='stale'&&<p className="news-warning">Mostrando la última actualización disponible.</p>}
   {busy&&!articles.length?<p className="news-empty">Preparando las noticias…</p>:!articles.length?<div className="news-empty"><Newspaper size={24} aria-hidden="true"/><p>{feed?.status==='unavailable'?'No pudimos cargar las noticias. Intentá actualizar en unos momentos.':playerId?'Todavía no hay noticias recientes sobre este jugador.':'No hay noticias recientes en esta categoría.'}</p>{category!=='all'&&<button className="button subtle" onClick={()=>setCategory('all')}>Ver todas las noticias</button>}</div>:<div className="news-stories">{articles.slice(0,expanded||more?40:3).map((a,index)=><NewsStory key={a.id} article={a} featured={index===0}/>)}</div>}
  </div>
  <footer className="news-footer"><span>Abrí cada titular para leer la nota original.</span>{!expanded&&articles.length>3&&<button className="news-more" aria-expanded={more} onClick={()=>setMore(v=>!v)}>{more?'Mostrar menos':'Ver más noticias'} <span aria-hidden="true">{more?'↑':'→'}</span></button>}{feed?.provider==='Currents'&&<a className="news-attribution" href="https://currentsapi.services/" target="_blank" rel="noopener noreferrer">Currents</a>}</footer>
 </section>;
}

function NewsStory({article:a,featured}:{article:NewsArticle;featured:boolean}){
 const image=newsImageUrl(a.imageUrl),[failed,setFailed]=useState<string|null>(null),showImage=!!image&&failed!==image;
 return <article className={'news-item news-story'+(featured?' news-story-featured':'')+(image?'':' news-story-text-only')}>
  {image&&<div className="news-story-media" data-image-state={showImage?undefined:'failed'}>
   {!showImage&&<Newspaper size={28} aria-hidden="true"/>}
   {/* Images are supplied by the news provider; no article scraping or server-side proxy. */}
   {showImage&&<NextImage unoptimized src={image} alt="" width={480} height={270} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(image)}/>}
  </div>}
  <div className="news-story-copy"><div className="news-story-meta"><span>{a.source}</span>{a.category!=='general'&&<span className={'news-category '+a.category}>{categories[a.category]}</span>}</div><a className="news-story-title" href={a.url} target="_blank" rel="noopener noreferrer"><strong>{a.title}</strong><ExternalLink size={13} aria-hidden="true"/></a><time dateTime={a.publishedAt??a.indexedAt}>{date(a.publishedAt??a.indexedAt)} ARG</time></div>
 </article>;
}
