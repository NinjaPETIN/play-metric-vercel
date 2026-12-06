'use client';
import {markets} from '../lib/analytics';
import {activeCatalogFilters,type CatalogFilters,type CatalogFilterKey} from '../lib/catalog-filters';
export default function CatalogScopeSummary({filters,onRemove,showLine=true,marketLabel}:{filters:CatalogFilters;showLine?:boolean;marketLabel?:string;onRemove?:(key:Exclude<CatalogFilterKey,'query'>)=>void}){
 const chips=activeCatalogFilters(filters).filter(chip=>!['market','windowSize','sort',...(!showLine?['minRate','lineRange','side']:[])].includes(chip.key));
 return <section className="catalog-scope-summary" aria-label="Condiciones del catálogo"><p><b>{marketLabel??(filters.market==='all'?'Puntos':markets[filters.market])}</b> · {filters.windowSize?'Hasta '+filters.windowSize+' partidos':'Temporada completa'} · {filters.venue==='home'?'Local':filters.venue==='away'?'Visitante':'Todas las localías'}{showLine&&<> · {filters.side==='under'?'Menos de':'Más de'} la referencia de cada jugador</>}</p>{chips.length>0&&<div>{chips.map(chip=><button type="button" key={chip.key} disabled={!onRemove} onClick={()=>onRemove?.(chip.key as Exclude<CatalogFilterKey,'query'>)} aria-label={'Quitar condición: '+chip.label}>{chip.label} <span aria-hidden="true">×</span></button>)}</div>}</section>;
}
