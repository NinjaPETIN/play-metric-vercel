'use client';
import {useMemo} from 'react';
import {markets,type Game,type Market} from '../lib/analytics';
import {resultInfluence} from '../lib/result-influence';
const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('es-AR',{maximumFractionDigits:1});
export default function ResultInfluence({games,market}:{games:Game[];market:Market}){
 const data=useMemo(()=>resultInfluence(games,market),[games,market]);
 return <details className="result-influence"><summary>Los partidos que más influyen en el promedio</summary><p>Promedio: <b>{fmt(data.average)}</b> · Mediana: <b>{fmt(data.median)}</b> · {data.n} PJ de {markets[market].toLowerCase()}.</p>{data.drivers.length?<><div className="influence-grid">{data.drivers.map(({game,result,without,change})=><article key={game.gameId??game.date}><small>{new Date(game.date+'T12:00:00Z').toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})} · {game.home?'Local':'Visitante'} vs. {game.opponent}</small><strong>{fmt(result)} {markets[market].toLowerCase()}</strong><span>{fmt(game.minutes)} minutos</span><p>Sin este partido, el promedio sería <b>{fmt(without)}</b> ({change>0?'+':''}{fmt(change)}).</p></article>)}</div><p className="distribution-note">Cada cálculo excluye un solo encuentro de la misma muestra. No cambia tus filtros ni explica la causa del rendimiento.</p></>:<p>Se necesitan al menos dos partidos con datos para medir la influencia de un encuentro.</p>}</details>;
}
