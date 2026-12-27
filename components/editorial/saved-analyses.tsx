'use client';
import Link from 'next/link';
import {ArrowUpRight,Bookmark,RefreshCw,ScanEye,FolderOpen} from 'lucide-react';
import type {Player} from '../../lib/data';
import type {DeskSummary} from '../../lib/research-store';
import {researchPath} from '../../lib/editorial-research';
import {markets} from '../../lib/analytics';
import Portrait from '../catalog-table-portrait';
import {fmt,useResearchIdentity} from './data';
import ResearchPlaceholder from './research-placeholder';
import useSavedAnalyses from './use-saved-analyses';
import ui from './workspace-home.module.css';
export function SavedAnalysisCards({rows,players,compact=false}:{rows:DeskSummary[];players:Player[];compact?:boolean}){
 return <div className={compact?ui.savedCompact:ui.savedGrid}>{rows.map(row=>{const id=row.selection.players[0],player=players.find(p=>p.id===id),path=researchPath(row.selection)+'&board='+row.id,review=new URLSearchParams({player:id,...(row.selection.season?{season:String(row.selection.season)}:{})});return <article key={row.id}><Link href={path} className={ui.person}><Portrait id={id} name={player?.name??'Jugador guardado'}/><span><strong>{player?.name??'Análisis guardado'}</strong><small>{markets[row.selection.market]} · {row.selection.last?'L'+row.selection.last:'Temporada'}{row.selection.players.length>1?' · '+row.selection.players.length+' jugadores':''}</small></span>{compact&&<ArrowUpRight size={15}/>}</Link>{!compact&&<><div className={ui.tags}><span>{markets[row.selection.market]}</span><span>{row.selection.last?'Últimos '+row.selection.last:'Temporada'}</span>{row.selection.line!==null&&<span>{row.selection.side==='under'?'Menos':'Más'} de {fmt(row.selection.line)}</span>}</div><small className={ui.savedDate}>Guardado el {new Date(row.createdAt).toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Argentina/Buenos_Aires'})} · {row.members} {row.members===1?'participante':'participantes'}</small><footer><Link href={path}>Abrir análisis <ArrowUpRight size={14}/></Link><Link href={'/seguimiento/revisar?'+review}>Revisar <ScanEye size={14}/></Link></footer></>}</article>;})}</div>;
}
export default function SavedAnalyses({players}:{players:Player[]}){
 const identity=useResearchIdentity(),saved=useSavedAnalyses();
 return <><section className={ui.section} aria-label="Análisis guardados"><header><h2><Bookmark size={18}/>Análisis guardados</h2><Link href="/elite"><FolderOpen size={15}/>Biblioteca privada</Link></header>{!identity.name?<div className={ui.empty}><p>Ingresá para reunir tus análisis.</p><Link className={ui.primary} href="/login?return_to=%2Fseguimiento%3Ftab%3Danalisis">Ingresar</Link></div>:saved.busy?<ResearchPlaceholder kind="list" label="Cargando análisis guardados…"/>:saved.error?<div className={ui.empty} role="alert"><p>{saved.error}</p><button className={ui.button} onClick={saved.reload}><RefreshCw size={15}/>Reintentar</button></div>:saved.rows.length?<SavedAnalysisCards rows={saved.rows} players={players}/>:<div className={ui.empty}><Bookmark size={25}/><h3>Tus próximos análisis, a mano.</h3><p>Guardalos desde la ficha de un jugador.</p><Link className={ui.button} href="/explorar">Explorar jugadores <ArrowUpRight size={15}/></Link></div>}</section><nav className={ui.savedLinks} aria-label="Más herramientas guardadas"><Link href="/?view=favorites"><Bookmark size={16}/>Estadísticas guardadas <ArrowUpRight size={14}/></Link></nav><section className={ui.reviewEntry}><div><span>REVISIÓN</span><h2>Volvé sobre tu lectura.</h2><p>Analizá un partido histórico antes de revelar el resultado.</p></div><Link className={ui.button} href="/seguimiento/revisar"><ScanEye size={17}/>Revisar un análisis</Link></section></>;
}
