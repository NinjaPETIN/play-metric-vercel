'use client';
import {useRef,useState} from 'react';
import {Download,X,Trash2,WifiOff} from 'lucide-react';
import type {Player} from '../lib/data';
import type {Game} from '../lib/analytics';
import type {ResearchSelection} from '../lib/editorial-research';
import {makeOfflineReading,readOfflineReadings,offlineReadingHtml,type OfflineReading} from '../lib/offline-reading';
import {useContinuityScope} from './local-continuity';
import ui from './research-actions.module.css';
export default function OfflineReadingControl({player,selection,games,line,sourceAt}:{player:Player;selection:ResearchSelection;games:Game[];line:number;sourceAt:string|null}){
 const scope=useContinuityScope(),key='sl:offline-readings:v1:'+scope,dialog=useRef<HTMLDialogElement>(null),[stored,setStored]=useState<{key:string;rows:OfflineReading[]}|null>(null),[message,setMessage]=useState(''),rows=stored?.key===key?stored.rows:[];
 function read(){try{return readOfflineReadings(localStorage.getItem(key));}catch{return [];}}
 function persist(next:OfflineReading[]){setStored({key,rows:next});try{localStorage.setItem(key,JSON.stringify(next));return true;}catch{return false;}}
 function download(row:OfflineReading){const url=URL.createObjectURL(new Blob([offlineReadingHtml(row,location.origin)],{type:'text/html;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='statlane-'+row.id+'-'+row.savedAt.slice(0,10)+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
 function save(){const row=makeOfflineReading(player,{...selection,players:selection.players.length?selection.players:[player.id]},games,line,sourceAt),current=read(),ok=persist([row,...current.filter(r=>r.path!==row.path)].slice(0,10));download(row);setMessage(ok?'Copia descargada. Abrí el archivo HTML sin conexión.':'Copia descargada; no pudimos conservarla en este navegador.');}
 return <div className={ui.offline}><button type="button" disabled={!games.length} onClick={save}><Download size={15}/>Copia sin conexión</button><button type="button" onClick={()=>{setStored({key,rows:read()});dialog.current?.showModal();}}><WifiOff size={15}/>Copias del dispositivo</button>{message&&<span role="status">{message}</span>}<dialog ref={dialog} className={ui.dialog} aria-label="Copias para consultar sin conexión"><header><h2>Copias del dispositivo</h2><button type="button" aria-label="Cerrar copias sin conexión" onClick={()=>dialog.current?.close()}><X size={20}/></button></header><p>Descargá el HTML para abrirlo sin internet. Cada copia conserva su fecha y sus filtros; no se actualiza en vivo.</p>{!rows.length&&<p>No guardaste copias en este navegador.</p>}<ul className={ui.versions}>{rows.map(r=><li key={r.savedAt+r.path}><div><strong>{r.name}</strong><small>{new Date(r.savedAt).toLocaleString('es-AR')} · {r.games.length} partidos</small></div><button type="button" aria-label={'Descargar copia de '+r.name} onClick={()=>download(r)}><Download size={16}/></button><button type="button" aria-label={'Eliminar copia de '+r.name} onClick={()=>persist(rows.filter(item=>item!==r))}><Trash2 size={16}/></button></li>)}</ul>{rows.length>0&&<button type="button" onClick={()=>persist([])}>Borrar copias del navegador</button>}</dialog></div>;
}
