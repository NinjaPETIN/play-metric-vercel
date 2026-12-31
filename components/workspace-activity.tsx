'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Bell,X} from 'lucide-react';
import {useLiveScores} from '../lib/use-live-scores';
import BackgroundNotifications from './background-notifications';
import type {BackgroundEvent} from '../lib/background-notifications';
import {activityChanges,activityDefaults,readActivity,type ActivityItem,type ActivitySnapshot} from '../lib/workspace-activity';
import type {NotebookSaved} from '../lib/notebook';
import type {BetFeed} from '../lib/bet-tickets';
import type {PlayerInjury} from '../lib/player-injuries';
import {useWatchlist} from './watchlist-provider';
import {researchRequest} from './editorial/data';
import ui from './workspace-tools.module.css';
type Prefs=typeof activityDefaults;
export default function WorkspaceActivity({scope}:{scope:string}){
 const dialog=useRef<HTMLDialogElement>(null),watch=useWatchlist(),live=useLiveScores(),[items,setItems]=useState<ActivityItem[]>([]),[prefs,setPrefs]=useState<Prefs>(activityDefaults),[ready,setReady]=useState(false),[seen,setSeen]=useState(0),[error,setError]=useState(''),previous=useRef<Partial<Record<ActivityItem['kind'],ActivitySnapshot[]>>>({}),key='sl:activity:v1:'+scope;
 useEffect(()=>{let active=true;queueMicrotask(()=>{if(!active)return;try{setItems(readActivity(sessionStorage.getItem(key)));const saved=JSON.parse(localStorage.getItem(key+':prefs')??'null');if(saved)setPrefs({games:typeof saved.games==='boolean'?saved.games:true,bets:typeof saved.bets==='boolean'?saved.bets:true,injuries:saved.injuries===true,readings:typeof saved.readings==='boolean'?saved.readings:true});const n=Number(sessionStorage.getItem(key+':seen'));if(Number.isFinite(n))setSeen(n);}catch{}setReady(true);});return()=>{active=false;};},[key]);
 const record=useCallback((kind:ActivityItem['kind'],rows:ActivitySnapshot[])=>{const changes=activityChanges(previous.current[kind]??null,rows);previous.current[kind]=[...rows,...(previous.current[kind]??[]).filter(old=>!rows.some(row=>row.id===old.id))].slice(0,700);if(!changes.length)return;setItems(old=>{const next=[...changes,...old].filter((r,i,all)=>all.findIndex(v=>v.id===r.id)===i).slice(0,40);try{sessionStorage.setItem(key,JSON.stringify(next));}catch{}return next;});},[key]);
 useEffect(()=>{if(!ready||!prefs.games||live.failed||live.feed?.status!=='ready'||!live.feed.fetchedAt||Date.now()-Date.parse(live.feed.fetchedAt)>90000||Date.now()-Date.parse(live.feed.fetchedAt)<-5000)return;const rows=live.feed.games.filter(g=>g.nbaId&&(watch.watch.teams.includes(g.home)||watch.watch.teams.includes(g.away))).map(g=>({id:g.nbaId!,kind:'games' as const,state:g.state,text:g.away+' vs. '+g.home+(g.state==='live'?' comenzó':' terminó'),href:'/partidos/'+g.nbaId,notify:['live','final'].includes(g.state)}));record('games',rows);
 },[ready,prefs.games,live.feed,live.failed,watch.watch.teams,key,record]);
 useEffect(()=>{
  if(!ready)return;const c=new AbortController();let running=false;
  const poll=async()=>{
   if(document.hidden||running)return;running=true;
   const requests:Promise<void>[]=[];
   requests.push(researchRequest<{events:BackgroundEvent[]}>('/api/account/notifications',undefined,c.signal).then(data=>{if(c.signal.aborted||!data.events.length)return;setItems(old=>{const incoming:ActivityItem[]=data.events.map(e=>({id:'background:'+e.id,kind:e.kind==='schedule'?'games':e.kind==='availability'?'injuries':'readings',text:e.text,href:e.href,at:Date.parse(e.at)}));const next=[...incoming,...old].filter((row,i,all)=>all.findIndex(v=>v.id===row.id)===i).sort((a,b)=>b.at-a.at).slice(0,40);try{sessionStorage.setItem(key,JSON.stringify(next));}catch{}return next;});}).catch(()=>{}));
   if(prefs.bets)requests.push(researchRequest<BetFeed>('/api/account/bets',undefined,c.signal).then(feed=>{
    if(c.signal.aborted)return;
    record('bets',feed.tickets.flatMap(t=>t.legs.flatMap((l,i)=>{const p=t.progress[i];return p.stale?[]:[{id:t.id+':'+i,kind:'bets' as const,state:p.state,text:l.playerName+(p.state==='reached'?' alcanzó su línea':p.state==='won'?' cerró con la línea cumplida':' cerró sin cumplir la línea'),href:'/seguimiento?tab=apuestas',notify:!p.manual&&['reached','won','lost'].includes(p.state)}];})));
   }));
   if(prefs.injuries)requests.push(researchRequest<{players:PlayerInjury[];dataStale?:boolean}>('/api/nba/injuries',undefined,c.signal).then(data=>{
    if(c.signal.aborted||data.dataStale)return;
    record('injuries',watch.watch.players.filter(id=>id.startsWith('nba:')).map(id=>{const playerId=id.slice(4),injury=data.players.find(p=>p.playerId===playerId);return {id:playerId,kind:'injuries' as const,state:injury?.status??'not-listed',text:injury?injury.name+': '+injury.status:'Un jugador seguido ya no figura en el reporte de lesiones',href:'/mesa?players='+playerId,notify:true};}));
   }));
   if(prefs.readings)requests.push(researchRequest<{rows:NotebookSaved[]}>('/api/account/libreta',undefined,c.signal).then(data=>{if(c.signal.aborted)return;record('readings',data.rows.flatMap(row=>row.readingReview&&row.readingReview.state!=='unknown'?[{id:row.key??row.pick.id,kind:'readings' as const,state:row.readingReview.state+':'+row.readingReview.reasons.join('|'),text:row.pick.player.name+': revisá tu lectura. '+row.readingReview.reasons.join(' '),href:'/libreta',notify:row.readingReview.state==='review'}]:[]));}));
   const results=await Promise.allSettled(requests);if(!c.signal.aborted)setError(results.some(r=>r.status==='rejected')?'No se pudo comprobar toda la actividad. Conservamos los avisos anteriores.':'');running=false;
  };
  void poll();const timer=setInterval(()=>void poll(),60000),visible=()=>void poll();document.addEventListener('visibilitychange',visible);
  return()=>{c.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[ready,prefs.bets,prefs.injuries,prefs.readings,key,watch.watch.players,record]);
 function configure(kind:keyof Prefs,enabled:boolean){const next={...prefs,[kind]:enabled};delete previous.current[kind];setPrefs(next);try{localStorage.setItem(key+':prefs',JSON.stringify(next));}catch{}}
 function markSeen(){const at=Date.now();setSeen(at);try{sessionStorage.setItem(key+':seen',String(at));}catch{}}
 const shown=items.filter(r=>r.id.startsWith('background:')||prefs[r.kind]),unread=shown.filter(r=>r.at>seen).length;
 return <><button type="button" className={ui.activityLauncher} aria-label={'Abrir actividad'+(unread?' · '+unread+' sin leer':'')} onClick={()=>dialog.current?.showModal()}><Bell size={18}/>{unread>0&&<span>{unread>9?'9+':unread}</span>}</button><dialog ref={dialog} className={ui.activityDialog} aria-label="Centro de actividad"><header><h2>Tu actividad</h2><button type="button" aria-label="Cerrar actividad" onClick={()=>dialog.current?.close()}><X size={20}/></button></header><details className={ui.activitySettings}><summary>Configurar avisos</summary>{([['games','Partidos de equipos seguidos'],['bets','Progreso de mis apuestas'],['injuries','Disponibilidad de jugadores seguidos'],['readings','Condiciones de mis lecturas']] as const).map(([kind,label])=><label key={kind}><input type="checkbox" checked={prefs[kind]} onChange={e=>configure(kind,e.target.checked)}/>{label}</label>)}<small>Avisos dentro de Statlane mientras la web está abierta. Preferencias en este dispositivo.</small><BackgroundNotifications key={scope}/></details>{error&&<p className={ui.activityError} role="status">{error}</p>}{unread>0&&<button type="button" onClick={markSeen}>Marcar como leídos</button>}{shown.length?<ul className={ui.activityList}>{shown.map(r=><li key={r.id} data-unread={r.at>seen}><Link href={r.href} onClick={()=>{markSeen();dialog.current?.close();}}>{r.text}<small>{new Date(r.at).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})} ARG</small></Link></li>)}</ul>:<p className={ui.activityEmpty}>Acá aparecerán las novedades de tus equipos, jugadores y tickets.</p>}</dialog></>;
}
