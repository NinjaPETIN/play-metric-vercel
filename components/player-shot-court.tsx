'use client';

import { useEffect, useState } from 'react';
import { loadCachedData } from '../lib/client-data-cache';
import type { RecentPlayerShots } from '../lib/player-shot-history';

type Zone = { key: string; label: string; attempts: number; made: number };

const locations = [
 { key: 'rim', label: 'Aro', x: 250, y: 119 },
 { key: 'paint', label: 'Pintura', x: 250, y: 193 },
 { key: 'mid', label: 'Media distancia', x: 140, y: 257 },
 { key: 'corner', label: 'Esquinas', x: 55, y: 115 },
 { key: 'arc', label: 'Triple frontal', x: 250, y: 358 },
];

const formatRate = new Intl.NumberFormat('es-AR', { style: 'percent', maximumFractionDigits: 1 });

export default function PlayerShotCourt({ zones, scope, id, season, competition }: { zones: Zone[]; scope: string; id: string; season: number; competition: string }) {
 const [result, setResult] = useState<RecentPlayerShots | null>(null);
 const [failed, setFailed] = useState(false);
 const [filter, setFilter] = useState<'all' | 'made' | 'missed'>('all');
 const [activeShot, setActiveShot] = useState<RecentPlayerShots['shots'][number] | null>(null);
 const [mode, setMode] = useState<'zones' | 'shots'>('zones');
 const [kind, setKind] = useState('all');
 const [game, setGame] = useState('all');
 const [zoneKey, setZoneKey] = useState<string | null>(null);
 const [retry, setRetry] = useState(0);
 const hasData = zones.some(zone => zone.attempts > 0);
 const showZones = hasData && mode === 'zones';
 useEffect(() => {
  if (showZones) return;
  let active = true;
  const params = new URLSearchParams({ season: String(season), competition });
  void loadCachedData<RecentPlayerShots>('/api/v1/players/' + id + '/shot-map?' + params, retry > 0)
   .then(data => { if (active) { setResult(data); setFailed(false); } })
   .catch(() => { if (active) setFailed(true); });
  return () => { active = false; };
 }, [showZones, id, season, competition, retry]);
 const shots = result?.shots ?? [];
 const shown = showZones ? [] : shots.filter(shot => (filter === 'all' || (filter === 'made') === shot.made) && (kind === 'all' || String(shot.value) === kind) && (game === 'all' || shot.date === game));
 const activeZone = zoneKey ? zones.find(zone => zone.key === zoneKey) : null;
 const attempts = showZones ? zones.reduce((n,z) => n + z.attempts,0) : shown.length;
 const made = showZones ? zones.reduce((n,z) => n + z.made,0) : shown.filter(s => s.made).length;
 return <section className="card profile-shot-map" aria-label="Mapa de tiro">
  <header><div><h3>Mapa de tiro</h3><p>{showZones ? scope + ' · Temporada completa' : 'Últimos ' + (result?.checked ?? 5) + ' partidos consultados'}</p></div><strong className="shot-court-rate">{attempts ? formatRate.format(made / attempts) : '—'}<small>{made}/{attempts} TC</small></strong></header>
  {hasData && <div className="shot-court-filters" role="group" aria-label="Vista del mapa de tiro">{([['zones','Zonas'],['shots','Tiros recientes']] as const).map(([key,label]) => <button type="button" key={key} aria-pressed={mode===key} onClick={()=>{setMode(key);setActiveShot(null);setZoneKey(null);}}>{label}</button>)}</div>}
  {!showZones && shots.length > 0 && <><div className="shot-court-selects"><select aria-label="Tipo de tiro del mapa" value={kind} onChange={e=>{setKind(e.target.value);setActiveShot(null);}}><option value="all">Todos los tiros</option><option value="2">Dobles</option><option value="3">Triples</option></select><select aria-label="Partido del mapa de tiro" value={game} onChange={e=>{setGame(e.target.value);setActiveShot(null);}}><option value="all">Todos los partidos</option>{Array.from(new Map(shots.map(s=>[s.date,s])).values()).map(s=><option key={s.date} value={s.date}>{s.date} · {s.opponent}</option>)}</select></div><div className="shot-court-filters" role="group" aria-label="Filtrar tiros">
   {([['all','Todos'],['made','Convertidos'],['missed','Fallados']] as const).map(([key,label]) =>
    <button type="button" key={key} aria-pressed={filter===key} onClick={() => { setFilter(key); setActiveShot(null); }}>{label}</button>)}
  </div></>}
  <svg viewBox="0 0 500 430" role={shown.length || showZones ? 'group' : 'img'} aria-label={shown.length ? 'Ubicaciones aproximadas de los tiros' : showZones ? 'Media cancha con porcentajes de acierto por zona' : 'Media cancha de referencia'}>
   <rect className="shot-floor" x="12" y="22" width="476" height="386" rx="11"/>
   <path className="shot-lane" d="M178 23h144v165H178Z"/>
   <path className="shot-lines" d="M12 22h476v386H12Z M178 22v166h144V22 M50 22v115a209 209 0 0 0 400 0V22 M193 188a57 57 0 0 0 114 0 M193 188a57 57 0 0 1 114 0 M217 408a33 33 0 0 1 66 0 M212 54h76 M250 54v13 M211 72a39 39 0 0 0 78 0"/>
   <circle className="shot-lines" cx="250" cy="75" r="8"/>
   {showZones && locations.map(({ key, label, x, y }) => {
    const zone = zones.find(item => item.key === key);
    if (!zone?.attempts) return null;
    return <g key={key} role="button" tabIndex={0} aria-label={label + ': ' + zone.made + ' de ' + zone.attempts + ' convertidos'} className={zoneKey===key?'shot-zone is-active':'shot-zone'} onClick={()=>setZoneKey(key)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setZoneKey(key);}}}>
     <title>{label}: {zone.made}/{zone.attempts}</title>
     <rect className="shot-zone-chip" x={x - 36} y={y - 20} width="72" height="29" rx="8"/>
     <text className="shot-zone-value" x={x} y={y}>{formatRate.format(zone.made / zone.attempts)}</text>
    </g>;
   })}
   {shown.map(shot => {
    const x = 12 + shot.x * 476 / 50;
    const y = 75 + shot.y * 8;
    const label = (shot.made ? 'Convertido' : 'Fallado') + ' · ' + shot.value + ' puntos · ' + shot.opponent + ' · ' + shot.date;
    return <circle key={shot.id} cx={x} cy={y} r="5" className={shot.made ? 'shot-dot made' : 'shot-dot missed'}
     role="button" tabIndex={0} aria-label={label} onClick={() => setActiveShot(shot)} onKeyDown={event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActiveShot(shot); }
     }}><title>{label}</title></circle>;
   })}
  </svg>
  {activeShot && !showZones && <p className="shot-court-detail" role="status">{activeShot.made ? 'Convertido' : 'Fallado'} · {activeShot.value} puntos · vs. {activeShot.opponent} · {activeShot.date}</p>}
  {showZones && activeZone && <p className="shot-court-detail" role="status">{activeZone.label} · {activeZone.made}/{activeZone.attempts} convertidos</p>}
  {!showZones && <><div className="shot-court-legend"><span><i className="made"/>Convertido</span><span><i className="missed"/>Fallado</span></div><p className="shot-map-empty" role="status">{shots.length ? shown.length + ' tiros con ubicación aproximada · ' + result?.games + '/' + result?.checked + ' partidos con datos' : failed ? 'No pudimos consultar los tiros recientes.' : result ? 'Sin tiros con ubicación disponibles.' : 'Buscando tiros con ubicación…'}</p>{failed&&<button type="button" className="button subtle" onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Reintentar mapa de tiro</button>}</>}
 </section>;
}
