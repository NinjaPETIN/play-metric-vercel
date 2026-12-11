'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Radio,X,ChevronDown} from 'lucide-react';
import type {LiveFeed} from '../lib/live-scores';
import {freshLiveNoticeFeed,nextLiveNotice,readLiveNoticeSeen,type LiveNoticeTracker} from '../lib/live-notice';
const storageKey='statlane:live-notices:v1';
let memorySeen:string[]=[];
export default function LiveGameNotice({feed,now,failed}:{feed:LiveFeed|null;now:number;failed:boolean}){
 const tracker=useRef<LiveNoticeTracker>({seen:[],previous:{}}),initialized=useRef(false);
 const [notice,setNotice]=useState<{ids:string[];started:boolean}|null>(null),[engaged,setEngaged]=useState(false),[expanded,setExpanded]=useState(false);
 useEffect(()=>{
  if(!initialized.current){let saved:string[]=[];try{saved=readLiveNoticeSeen(sessionStorage.getItem(storageKey));}catch{}tracker.current.seen=[...new Set([...saved,...memorySeen])].slice(-64);initialized.current=true;}
  const next=nextLiveNotice(tracker.current,feed,now,failed);
  if(!next.games.length){tracker.current=next.tracker;return;}
  let active=true;queueMicrotask(()=>{if(!active)return;tracker.current=next.tracker;memorySeen=next.tracker.seen;try{sessionStorage.setItem(storageKey,JSON.stringify(memorySeen));}catch{}setNotice({ids:next.games.map(game=>game.nbaId!),started:next.started});});
  return()=>{active=false;};
 },[feed,now,failed]);
 useEffect(()=>{if(!notice||engaged||expanded)return;const timer=setTimeout(()=>setNotice(null),12000);return()=>clearTimeout(timer);},[notice,engaged,expanded]);
 function dismiss(){setNotice(null);setEngaged(false);setExpanded(false);}
 if(!notice||!freshLiveNoticeFeed(feed,now,failed))return null;
 const games=feed.games.filter(game=>game.state==='live'&&notice.ids.includes(game.nbaId??''));
 if(!games.length)return null;
 return <aside className="live-notice-wrap" aria-label="Aviso de partidos en vivo" onPointerEnter={()=>setEngaged(true)} onPointerLeave={()=>setEngaged(false)} onFocusCapture={()=>setEngaged(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setEngaged(false);}}><button type="button" className="live-notice-dismiss" onClick={dismiss} aria-label="Cerrar aviso de partidos en vivo"><X size={18}/></button><details className="live-game-notice" onToggle={e=>setExpanded(e.currentTarget.open)}><summary><Radio size={18} aria-hidden="true"/><span role="status">{notice.started?(games.length===1?'Comenzó el partido':'Comenzaron los partidos'):'NBA en vivo'} · {games.length}</span><ChevronDown size={16}/></summary><div className="live-notice-heading"><strong>Partidos en vivo</strong></div><div className="live-notice-games">{games.slice(0,2).map(game=><Link key={game.nbaId} href={'/partidos/'+game.nbaId+'?matchTab=live'} aria-label={'Seguir en vivo '+game.awayName+' contra '+game.homeName}><span><i aria-hidden="true"/>EN VIVO · {game.away} vs. {game.home}</span><strong>{game.awayScore??'—'} – {game.homeScore??'—'}</strong><small>{game.detail} · Ver partido →</small></Link>)}</div>{games.length>2&&<Link className="live-notice-more" href="/?view=calendar">Ver jornada · {games.length} partidos en vivo →</Link>}</details></aside>;
}
