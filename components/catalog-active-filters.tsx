'use client';
import {X} from 'lucide-react';
import {useRef} from 'react';
import {activeCatalogFilters,type CatalogFilterKey,type CatalogFilters} from '../lib/catalog-filters';
export default function CatalogActiveFilters({filters,query,onRemove,onClear}:{filters:CatalogFilters;query:string;onRemove:(key:CatalogFilterKey)=>void;onClear:()=>void}){
 const chips=activeCatalogFilters(filters,query);
 const root=useRef<HTMLElement>(null);
 function keepFocus(index:number){requestAnimationFrame(()=>{const buttons=root.current?.querySelectorAll<HTMLButtonElement>('button');const target=buttons?.[Math.min(index,buttons.length-1)]??document.querySelector<HTMLButtonElement>('.catalog-command-actions>button');target?.focus({preventScroll:true});});}
 if(!chips.length)return null;
 return <section ref={root} className="catalog-active-filters" aria-label="Filtros activos"><span>Tu selección</span><div>{chips.map(({key,label},index)=><button type="button" key={key} onClick={()=>{onRemove(key);keepFocus(index);}} aria-label={'Quitar filtro: '+label}><span>{label}</span><X size={14} aria-hidden="true"/></button>)}</div><button type="button" className="catalog-clear-filters" onClick={()=>{onClear();keepFocus(0);}}>Limpiar todo</button></section>;
}
