'use client';
import {createContext,useContext,useEffect,useState,useRef,type ReactNode} from 'react';
import type {Watchlist} from '../lib/watchlist-store';
import {useRouter} from 'next/navigation';
import {Star,Check,X,TriangleAlert} from 'lucide-react';
const empty:Watchlist={players:[],teams:[]};
const Context=createContext<{watch:Watchlist;authenticated:boolean;loading:boolean;busy:boolean;error:string;followMany:(players:string[],teams:string[])=>Promise<void>;toggle:(kind:'players'|'teams',item:string)=>Promise<void>}>({watch:empty,authenticated:false,loading:true,busy:false,error:'',followMany:async()=>{},toggle:async()=>{}});
export function WatchlistProvider({children}:{children:ReactNode}){
 const sending=useRef(false);
 const [notice,setNotice]=useState<{text:string;error:boolean}|null>(null);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(null),notice.error?10000:5000);return()=>clearTimeout(timer);},[notice]);
 const [watch,setWatch]=useState<Watchlist>(empty),[authenticated,setAuthenticated]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();fetch('/api/account/watchlist',{cache:'no-store',signal:controller.signal}).then(async r=>{if(r.status===401)return;if(!r.ok)throw Error('No pudimos cargar tu seguimiento.');setWatch(await r.json());setAuthenticated(true);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
 async function followMany(players:string[],teams:string[]){
  if(sending.current)throw Error('Esperá a que termine la operación anterior.');
  sending.current=true;setBusy(true);setError('');let next=watch,added=0;
  try{for(const kind of ['players','teams'] as const){const items=[...new Set(kind==='players'?players:teams)].slice(0,3);for(const item of items){if(next[kind].includes(item))continue;const response=await fetch('/api/account/watchlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,item,saved:true}),signal:AbortSignal.timeout(15000)}),body=await response.json() as Watchlist&{error?:string};if(!response.ok)throw Error(body.error??'No pudimos guardar tus preferencias.');next={players:body.players,teams:body.teams};setAuthenticated(true);setWatch(next);added++;}}}
  catch(error){const text=(added?'Guardamos parte de tu selección. Volvé a intentar para completar. ': '')+(error instanceof Error?error.message:'No pudimos guardar tus preferencias.');setError(text);throw Error(text);}finally{sending.current=false;setBusy(false);}
 }
 async function toggle(kind:'players'|'teams',item:string){if(sending.current)return;sending.current=true;setBusy(true);setError('');try{const r=await fetch('/api/account/watchlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,item,saved:!watch[kind].includes(item)})}),next=await r.json() as Watchlist&{error?:string};if(!r.ok)throw Error(next.error??'No pudimos guardar tu seguimiento.');setWatch(next);setNotice({text:next[kind].includes(item)?'Guardado en tu seguimiento.':'Se quitó de tu seguimiento.',error:false});}catch(e){const text=e instanceof Error?e.message:'No pudimos guardar tu seguimiento.';setError(text);setNotice({text,error:true});}finally{sending.current=false;setBusy(false);}}
 return <Context.Provider value={{watch,authenticated,loading,busy,error,toggle,followMany}}>{children}{notice&&<div className="sl-action-notice" data-error={notice.error} role={notice.error?'alert':'status'}>{notice.error?<TriangleAlert size={18} aria-hidden="true"/>:<Check size={18} aria-hidden="true"/>}<span>{notice.text}</span><button type="button" aria-label="Cerrar confirmación de seguimiento" onClick={()=>setNotice(null)}><X size={17}/></button></div>}</Context.Provider>;
}
export const useWatchlist=()=>useContext(Context);
export function FollowButton({item,kind='players',name,showLabel=false}:{item:string;kind?:'players'|'teams';name:string;showLabel?:boolean}){
 const state=useWatchlist(),router=useRouter(),saved=state.watch[kind].includes(item);
 return <button className={'icon sl-follow-button'+(saved?' saved':'')+(showLabel?' labeled':'')} disabled={state.loading||state.busy} aria-label={(saved?'Dejar de seguir a ':'Seguir a ')+name} aria-pressed={saved} title={saved?'Dejar de seguir':'Seguir'} onClick={()=>{if(!state.authenticated){router.push('/login?return_to='+encodeURIComponent(window.location.pathname+window.location.search));return;}void state.toggle(kind,item);}}><Star size={20} fill={saved?'currentColor':'none'}/>{showLabel&&<span>{saved?'Siguiendo':'Seguir'}</span>}</button>;
}
