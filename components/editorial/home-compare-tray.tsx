'use client';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {Columns3,X} from 'lucide-react';
import type {Player} from '../../lib/data';
import Portrait from '../catalog-table-portrait';
import css from './home-compare-tray.module.css';

export default function HomeCompareTray({players,ids,href,upgrade,onRemove,onClear}:{players:Player[];ids:string[];href:string;upgrade:boolean;onRemove:(id:string)=>void;onClear:()=>void}){
 const target=typeof document==='undefined'?null:document.querySelector('[data-product-workspace]');
 function recoverFocus(){requestAnimationFrame(()=>{const node=document.querySelector<HTMLElement>('[data-home-compare] button')??document.querySelector<HTMLElement>('#home-filtered-content button[aria-label^="Comparar a"]')??document.querySelector<HTMLElement>('[data-home-layout-open]');node?.focus();});}
 if(!ids.length||!target)return null;
 return createPortal(<aside className={css.tray} data-home-compare aria-label="Jugadores para comparar"><div className={css.people}>{ids.map(id=>{const p=players.find(p=>p.id===id),name=p?.name??'Jugador seleccionado';return <div className={css.person} key={id}><Portrait id={id} name={name}/><span>{name}</span><button type="button" onClick={()=>{onRemove(id);recoverFocus();}} aria-label={'Quitar de comparación a '+name}><X size={15}/></button></div>;})}</div><span className={css.count} role="status">{ids.length===1?'Elegí otro jugador':'2 jugadores'}</span>{ids.length===2?<Link className={css.primary} href={href}><Columns3 size={17}/>{upgrade?'Comparar con Pro':'Comparar 2'}</Link>:<button className={css.primary} type="button" disabled><Columns3 size={17}/>Comparar 2</button>}<button className={css.clear} type="button" onClick={()=>{onClear();recoverFocus();}} aria-label="Vaciar comparación"><X size={18}/></button></aside>,target);
}
