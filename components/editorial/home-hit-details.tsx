'use client';
import {useRef} from 'react';
import {Info,X} from 'lucide-react';
import type {CatalogStat} from '../../lib/catalog-summary';
import {homeHitBreakdown} from '../../lib/workspace-home';
import {fmt} from './data';
import ui from './home-dashboard.module.css';
export default function HomeHitDetails({stat,name}:{stat:CatalogStat;name:string}){
 const dialog=useRef<HTMLDialogElement>(null),counts=homeHitBreakdown(stat);
 return <div className={ui.referenceMetric}><button type="button" className={ui.rateButton} aria-label={'Ver distribución de '+name} aria-haspopup="dialog" disabled={!counts} onClick={()=>dialog.current?.showModal()}><b>{stat.rate===null?'—':Math.round(stat.rate*100)+'%'}</b><small>{counts?<>{counts.above}/{counts.n} · Sobre {fmt(counts.line)}</>:'Sin detalle disponible'}</small>{counts&&<Info size={13}/>}</button><dialog ref={dialog} className={ui.homeDialog} aria-label={'Distribución de '+name}><header><h2>Distribución de resultados</h2><button type="button" aria-label="Cerrar distribución" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>{counts&&<div className={ui.hitContent}><strong>{name}</strong><p>Referencia {fmt(counts.line)} · {counts.n} partidos</p><div className={ui.hitStrip} role="img" aria-label={`${counts.above} sobre, ${counts.equal} iguales y ${counts.below} bajo la referencia`}><i data-kind="above" style={{flex:counts.above}}/><i data-kind="equal" style={{flex:counts.equal}}/><i data-kind="below" style={{flex:counts.below}}/></div><dl>{[{key:'above',label:'Sobre',n:counts.above},{key:'equal',label:'Iguales',n:counts.equal},{key:'below',label:'Bajo',n:counts.below}].map(row=><div data-kind={row.key} key={row.key}><dt>{row.label}</dt><dd>{row.n}<small>/{counts.n} PJ</small></dd></div>)}</dl></div>}<footer><button className={ui.primary} type="button" onClick={()=>dialog.current?.close()}>Listo</button></footer></dialog></div>;
}
