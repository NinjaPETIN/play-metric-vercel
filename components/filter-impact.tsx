import ui from './research-actions.module.css';
export function FilterImpact({before,after,pending=false,unit='Partidos'}:{before:{n:number;average?:number|null;rate?:number|null};after:{n:number;average?:number|null;rate?:number|null}|null;pending?:boolean;unit?:string}){
 const fmt=(n:number|null|undefined)=>n==null?'—':n.toLocaleString('es-AR',{maximumFractionDigits:1});
 return <section className={ui.impact} aria-label="Impacto de los filtros" aria-live="polite"><h3>Antes → Con estos filtros</h3>{!after||pending?<small>{pending?'Actualizando la muestra…':'Aplicá para consultar esta temporada o competición.'}</small>:<dl><div><dt>{unit}</dt><dd>{before.n} → {after.n}</dd></div>{before.average!==undefined&&<div><dt>Promedio</dt><dd>{fmt(before.average)} → {fmt(after.average)}</dd></div>}{before.rate!==undefined&&<div><dt>Cumplimiento</dt><dd>{fmt(before.rate==null?null:before.rate*100)}% → {fmt(after.rate==null?null:after.rate*100)}%</dd></div>}</dl>}</section>;
}
