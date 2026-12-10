'use client';
import {activeCatalogFilters,type CatalogFilters,type CatalogFilterKey} from '../lib/catalog-filters';
export default function CatalogScopeSummary({filters,onRemove,showLine=true}:{filters:CatalogFilters;showLine?:boolean;marketLabel?:string;onRemove?:(key:Exclude<CatalogFilterKey,'query'>)=>void}){
 const chips=activeCatalogFilters(filters).filter(chip=>!['market','windowSize','sort',...(!showLine?['minRate','lineRange','side']:[])].includes(chip.key));
 if(!chips.length)return null;
 return <section className="catalog-scope-summary" aria-label="Filtros activos"><div>{chips.map(chip=><button type="button" key={chip.key} disabled={!onRemove} onClick={()=>onRemove?.(chip.key as Exclude<CatalogFilterKey,'query'>)} aria-label={'Quitar condición: '+chip.label}>{chip.label} <span aria-hidden="true">×</span></button>)}</div></section>;
}
