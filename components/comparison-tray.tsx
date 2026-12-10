'use client';
import {Columns2,X} from 'lucide-react';
import CatalogTablePortrait from './catalog-table-portrait';
import type {Player} from '../lib/data';
import {resolvePlayerPath} from '../lib/player-path';
export default function ComparisonTray({ids,players,limit,onRemove,onClear,onCompare}:{ids:string[];players:Player[];limit:number;onRemove:(id:string)=>void;onClear:()=>void;onCompare:()=>void}){
 if(!ids.length)return null;
 return <section className="comparison-tray" aria-label="Jugadores para comparar">
  <header><div><h3><Columns2 size={18} aria-hidden="true"/>Comparar jugadores</h3></div><span className="comparison-tray-count" role="status" aria-live="polite">{ids.length} de {limit} jugadores</span></header>
  <div className="comparison-tray-players">{ids.map(id=>{const p=players.find(p=>p.id===id),name=p?.name??resolvePlayerPath(id)?.player?.name??'Jugador '+id;return <button key={id} type="button" className="comparison-person" aria-label={'Quitar de comparación: '+name} onClick={()=>onRemove(id)} title={name}><CatalogTablePortrait id={id} name={name}/><span><strong>{name}</strong><small>{p?.currentTeam??p?.team??'Seleccionado'}</small></span><X size={16} aria-hidden="true"/></button>;})}</div>
  <footer>{ids.length<2&&<p>Elegí al menos 2 jugadores.</p>}<div><button type="button" className="button subtle" onClick={onClear}>Vaciar</button><button type="button" className="button" disabled={ids.length<2} onClick={onCompare}>Comparar selección <span aria-hidden="true">→</span></button></div></footer>
 </section>;
}
