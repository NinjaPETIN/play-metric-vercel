'use client';
import {forecastComparison} from '../lib/forecast-experience';
import css from './match-forecast.module.css';
export default function ForecastComparison({projected,actual,voided=false,name}:{projected:number|null|undefined;actual:number|null|undefined;voided?:boolean;name:string}){
 const c=forecastComparison(projected,actual,voided);
 return <dl className={css.comparison} data-result={c.state} aria-label={'Previsto, real y diferencia de '+name}><div><dt>Previsto</dt><dd>{c.projected===null?'—':c.projected.toLocaleString('es-AR',{maximumFractionDigits:1})}</dd></div><div><dt>Real</dt><dd>{c.state==='void'?'No participó':c.actual===null?'Pendiente':c.actual.toLocaleString('es-AR',{maximumFractionDigits:1})}</dd></div><div><dt>Diferencia</dt><dd>{c.difference===null?'—':(c.difference>0?'+':'')+c.difference.toLocaleString('es-AR',{maximumFractionDigits:1})}</dd></div><div className={css.comparisonNote}><dt className="sr-only">Cálculo</dt><dd>{c.state==='unestimated'?'Sin estimación previa':'Real − Previsto'}</dd></div></dl>;
}
