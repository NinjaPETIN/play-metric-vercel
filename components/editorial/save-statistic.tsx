'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {BookmarkCheck,Bookmark} from 'lucide-react';
import {useResearchIdentity,researchRequest} from './data';
import type {Market} from '../../lib/analytics';
import type {Competition} from '../../lib/competitions';
import styles from './editorial.module.css';
export default function SaveStatistic({player,market,season,competition,returnTo}:{player:string;market:Market;season:number;competition:Competition;returnTo:string}){
 const identity=useResearchIdentity(),[favorites,setFavorites]=useState<string[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),key=player+':'+market,saved=favorites?.includes(key)??false;
 useEffect(()=>{if(!identity.name)return;const controller=new AbortController();researchRequest<{favorites:string[]}>('/api/favorites',undefined,controller.signal).then(data=>{if(!controller.signal.aborted)setFavorites(data.favorites);}).catch(()=>{if(!controller.signal.aborted)setError('No pudimos leer tu seguimiento.');});return()=>controller.abort();},[identity.name]);
 if(!identity.name)return <Link className={styles.secondary} href={'/login?return_to='+encodeURIComponent(returnTo)}>Guardar estadística <Bookmark size={15}/></Link>;
 return <div><button className={styles.secondary} disabled={busy} aria-pressed={saved} onClick={async()=>{if(busy)return;setBusy(true);setError('');try{await researchRequest('/api/favorites',{propId:key,saved:!saved,season,competition});setFavorites(old=>saved?(old??[]).filter(id=>id!==key):[...new Set([...(old??[]),key])]);}catch(e){setError(e instanceof Error?e.message:'No pudimos guardar esta estadística.');}finally{setBusy(false);}}}>{saved?<BookmarkCheck size={15}/>:<Bookmark size={15}/>} {busy?'Guardando…':saved?'Estadística guardada':'Guardar estadística'}</button>{error&&<p className={styles.formError} role="status">{error}</p>}</div>;
}
