'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowUpRight,Search,X,UsersRound,Shield} from 'lucide-react';
import {teamNames} from '../lib/team-overview';
import {useResearchDirectory} from './editorial/data';
import {parseSearchIntent} from '../lib/search-intent';
import {browserDefaults,playerBrowserPath} from '../lib/player-browser';
import ui from './workspace-search.module.css';
export default function WorkspaceSearch(){
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),[open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(0),router=useRouter();
 const {data,error,reload}=useResearchDirectory(open),normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const intent=parseSearchIntent(query),intentAction=!!intent.destination||intent.chips.length>0,intentHref=intent.destination?.href??playerBrowserPath('catalog',{...browserDefaults('catalog'),...intent.patch});
 const found=[...(data?.players??[]).filter(p=>normalize(p.name).includes(normalize(query))).slice(0,8).map(p=>({...p,team:false})),...(query.trim()?Object.entries(teamNames).filter(([id,name])=>normalize(id+' '+name).includes(normalize(query))).slice(0,4).map(([id,name])=>({id,name,team:true})):[])];
 function show(){setOpen(true);if(!dialog.current?.open)dialog.current?.showModal();input.current?.focus();}
 function close(){dialog.current?.close();setOpen(false);}
 function applyIntent(){close();router.push(intentHref);}
 function select(id:string,team=false){close();router.push(team?'/equipos/'+id:'/mesa?players='+id);}
 useEffect(()=>{const listener=(event:KeyboardEvent)=>{if(event.key==='/'&&event.target instanceof Element&&!event.target.closest('input,textarea,select,[contenteditable]')){event.preventDefault();setOpen(true);if(!dialog.current?.open)dialog.current?.showModal();input.current?.focus();}};document.addEventListener('keydown',listener);return()=>document.removeEventListener('keydown',listener);},[]);
 return <><button className={ui.trigger} title="Buscá por nombre o escribí qué querés analizar" aria-label="Buscar jugadores" aria-haspopup="dialog" aria-expanded={open} onClick={show}><Search size={18}/><span>Buscar jugador o equipo</span><kbd>/</kbd></button>
 <dialog ref={dialog} className={ui.dialog} aria-label="Buscar jugadores" onClose={()=>setOpen(false)} onClick={event=>{if(event.target===event.currentTarget)close();}}>
  <header><Search size={20}/><input ref={input} aria-label="Jugador o equipo" autoComplete="off" placeholder="Jugador, equipo o: rebotes, últimos 10…" maxLength={180} value={query} onChange={event=>{setQuery(event.target.value);setActive(0);}} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setActive(i=>Math.max(0,Math.min(found.length-1,i+1)));}if(event.key==='ArrowUp'){event.preventDefault();setActive(i=>Math.max(0,i-1));}if(event.key==='Enter'&&intentAction){event.preventDefault();applyIntent();return;}if(event.key==='Enter'&&found[active]){event.preventDefault();select(found[active].id,found[active].team);}}}/><button aria-label="Cerrar búsqueda" onClick={close}><X size={20}/></button></header>
  <div className={ui.results}>{open&&<>{intentAction&&<section className={ui.intent} aria-label="Búsqueda interpretada"><strong>{intent.destination?'Ir a '+intent.destination.label:'Filtros interpretados'}</strong><div>{intent.chips.map(chip=><span key={chip}>{chip}</span>)}{intent.unrecognized&&<span>Nombre/equipo: {intent.unrecognized}</span>}</div><button type="button" onClick={applyIntent}>{intent.destination?'Abrir':'Ver jugadores con estos filtros'}<ArrowUpRight size={16}/></button>{!intent.destination&&<small>Podés ajustar los filtros en los resultados.</small>}</section>}<small>{query?'RESULTADOS':'JUGADORES NBA'}</small>{!query&&<div className={ui.suggestions} role="group" aria-label="Sugerencias de búsqueda">{['Rebotes últimos 10','Juegan hoy','Mis apuestas'].map(text=><button type="button" key={text} onClick={()=>{setQuery(text);setActive(0);input.current?.focus();}}>{text}</button>)}</div>}{found.map((person,index)=><button key={person.id} data-active={active===index} onClick={()=>select(person.id,person.team)}><i>{person.team?<Shield size={19}/>:<UsersRound size={19}/>}</i><span>{person.name}<small>{person.team?'Equipo':'Jugador'}</small></span><ArrowUpRight size={17}/></button>)}{!data&&!error&&<p role="status">Buscando jugadores…</p>}{error&&<button onClick={reload}>Reintentar búsqueda</button>}{data&&!found.length&&<p role="status">No encontramos coincidencias.</p>}</>}</div>
 </dialog></>;
}
