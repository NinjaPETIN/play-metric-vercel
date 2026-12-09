'use client';
import TeamLogo from './team-logo';
import {useHistoryChartTooltip} from './history-chart-tooltip';
import VisualMarkupEditor from './visual-markup';
import {useId,useRef,useState} from 'react';
import ChartSpanControls,{useChartSpan} from './chart-span';
import {historyChartRows} from '../lib/catalog-workspace';
import {useChartSelection} from './local-continuity';
import {selectionFingerprint} from '../lib/experience-continuity';
import { markets, value, type Game, type Market } from '../lib/analytics';
import { useReadingPreferences } from './reading-preferences';
import type { TeamGame } from '../lib/nba-snapshot';
const number = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
export default function InteractiveHistoryChart({ games, market, line, side, teamGames = [], referenceKind = 'automatic', book,sharedMax,selectionScope,onSelectSample }: {
    games: Game[];
    market: Market;
    line: number;
    side: 'over' | 'under';
    teamGames?: TeamGame[];
    referenceKind?: 'automatic'|'custom'|'market';
    book?:string;sharedMax?:number;selectionScope?:string;onSelectSample?:(keys:string[])=>void;
}) {
    const { reduced } = useReadingPreferences();
    const chartKey=selectionFingerprint(JSON.stringify([selectionScope,market,games.map(g=>[g.gameId??g.date,g.team,g.opponent,value(g,market)])]));
    const [selected,setSelected]=useChartSelection(chartKey);
    const rootRef=useRef<HTMLDivElement>(null),plotRef=useRef<HTMLDivElement>(null),tooltipRef=useRef<HTMLDivElement>(null),tooltipId=useId();
    const rows=historyChartRows(games,market),span=useChartSpan(rows,plotRef,onSelectSample);
    const max = sharedMax&&Number.isFinite(sharedMax)&&sharedMax>0?sharedMax:Math.max(1, line, ...rows.map(g => value(g, market)!)) * 1.15;
    const [hover,setHover]=useState<string|null>(null);
    const active = rows.find(g => (g.gameId ?? g.date) === (hover??selected));
    const activeId=active?(active.gameId??active.date):null,tooltipPosition=useHistoryChartTooltip(rootRef,plotRef,tooltipRef,activeId,!span.enabled);
    const compact=rows.length<=10&&rows.every(g=>number(value(g,market)!).length<=2);
    const dateLabel = (date: string) => new Date(date + 'T12:00:00Z').toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const period = rows.length ? dateLabel(rows[0].date) + ' – ' + dateLabel(rows[rows.length - 1].date) : '';
    const result = active ? teamGames.find(g => active.gameId ? g.id === active.gameId : g.date === active.date && (active.home ? g.away : g.home) === active.opponent && (!active.team || (active.home ? g.home : g.away) === active.team)) : null;
    return <div ref={rootRef} className="ux-chart" onKeyDown={event=>{if(event.key==='Escape'&&!span.enabled){setHover(null);setSelected(null);}}}><div className="ux-chart-caption"><div><strong>{markets[market]}</strong><small className="ux-chart-period">{period}{period&&' · '}Más reciente a la derecha</small>{!reduced&&<small className="line-origin">{referenceKind==='market'?'Línea de '+(book??'mercado')+' · seleccionada':referenceKind==='custom'?'Tu línea personalizada':'Referencia automática'}</small>}</div><span>{rows.length} PJ{!reduced && <> · {side === 'over' ? 'Más de' : 'Menos de'} <b>{number(line)}</b></>}</span></div><div className="ux-chart-scroll" tabIndex={0} role="region" aria-label="Historial por partido; desplazá para ver toda la muestra"><div ref={plotRef} data-inspecting={!!active&&!span.enabled||undefined} onClickCapture={span.clickCapture} onPointerDown={span.down} onPointerMove={span.move} onPointerUp={span.finish} onPointerCancel={span.finish} onLostPointerCapture={span.cancel} className={'ux-chart-plot'+(span.enabled?' is-selecting-range':'')} data-compact={compact} style={{ minWidth: compact?'100%':Math.max(280, rows.length * 32) }}>
 {!reduced && <div className="ux-chart-line" style={{ bottom: (line / max * 100) + '%' }}><span>{number(line)}</span></div>}
 {rows.map((g,index) => { const v = value(g, market)!, id = g.gameId ?? g.date, hit = side === 'over' ? v > line : v < line; return <button type="button" key={id} data-active={id===(active?.gameId??active?.date)} data-game-index={index} aria-describedby={id===activeId&&tooltipPosition?tooltipId:undefined} tabIndex={id===selected?0:!rows.some(row=>(row.gameId??row.date)===selected)&&index===rows.length-1?0:-1} aria-pressed={span.enabled?span.selected(index):id===selected} aria-label={`${g.date}, ${g.home ? 'local' : 'visitante'} contra ${g.opponent}: ${number(v)} ${markets[market]}, ${number(g.minutes)} minutos${reduced ? '' : v === line ? ', empate' : hit ? ', cumple' : ', no cumple'}`} className={'ux-chart-bar '+(span.enabled&&span.selected(index)?'is-in-span ':'') + (reduced ? 'neutral' : v === line ? 'push' : hit ? 'positive' : 'negative')} onPointerEnter={event=>{if(!span.enabled&&event.pointerType==='mouse')setHover(id);}} onPointerLeave={()=>setHover(null)} onClick={() => {if(span.enabled){span.point(index);return;}setHover(null);setSelected(id);}} onFocus={e => {setHover(null);if(!span.enabled)setSelected(id);e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'});}} onKeyDown={e => { if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
        e.preventDefault();
        const buttons=e.currentTarget.parentElement?.querySelectorAll('button');
        const next = e.key==='Home'?buttons?.[0]:e.key==='End'?buttons?.[buttons.length-1]:e.key === 'ArrowLeft' ? e.currentTarget.previousElementSibling : e.currentTarget.nextElementSibling;
        if (next instanceof HTMLButtonElement)
            next.focus();
    } }}><span className="ux-chart-column" style={{ height: Math.max(1, v / max * 100) + '%' }}><b>{number(v)}</b></span><span className="ux-chart-opponent"><TeamLogo team={g.opponent} size={16}/><span>{g.opponent}</span>{!reduced&&<i className="ux-chart-outcome" aria-hidden="true">{v===line?'=':hit?'✓':'×'}</i>}</span><small>{g.date.slice(8)}/{g.date.slice(5, 7)}</small></button>; })}</div></div>{active&&!span.enabled&&<div ref={tooltipRef} id={tooltipId} role="tooltip" aria-hidden={!tooltipPosition} data-positioned={!!tooltipPosition} className="ux-chart-tooltip" style={tooltipPosition??undefined}><strong>{active.home?'vs.':'@'} {active.opponent} · {dateLabel(active.date)}</strong><span>{number(value(active,market)!)} {markets[market].toLowerCase()}{!reduced&&<> · {value(active,market)===line?'Empate':(side==='over'?value(active,market)!>line:value(active,market)!<line)?'Cumple':'No cumple'} {number(line)}</>}</span></div>}<VisualMarkupEditor selecting={span.enabled} reduced={reduced} targetRef={plotRef} scope={chartKey} rows={rows} market={market} line={line} side={side}/>{onSelectSample&&<ChartSpanControls reduced={reduced} span={span} rows={rows} market={market} line={line} side={side}/>} {!reduced&&<div className="ux-chart-key"><span className="is-hit">✓ Cumple</span><span className="is-miss">× No cumple</span><span className="is-push">= Empate</span></div>}<div className="ux-chart-inspector" aria-live="polite">{active ? <><strong>{new Date(active.date + 'T12:00:00Z').toLocaleDateString('es-AR')} · {active.home ? 'Local vs.' : 'Visitante vs.'} {active.opponent}</strong><span>{result && `${result.away} ${result.awayScore} – ${result.homeScore} ${result.home} · `}{number(value(active, market)!)} {markets[market].toLowerCase()} · {number(active.minutes)} min{!reduced && ' · ' + (value(active, market) === line ? 'Empate' : (side === 'over' ? value(active, market)! > line : value(active, market)! < line) ? 'Cumple' : 'No cumple')}</span><a href={active.gameId ? '/partidos/' + active.gameId : '#perfil-partidos'}>{active.gameId ? 'Ver resultado y partido' : 'Ver historial del jugador'} →</a><button type="button" className="chart-inspection-clear" aria-label="Limpiar selección del gráfico" onClick={()=>{setHover(null);setSelected(null);}}>Mostrar todos</button></> : <span>Tocá una barra para consultar fecha, rival, minutos y resultado.</span>}</div></div>;
}

