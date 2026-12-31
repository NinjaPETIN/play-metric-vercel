'use client';
import {useRef,useState} from 'react';
import {History,X} from 'lucide-react';
import type {DeskVersion} from '../lib/research-store';
import type {ResearchSelection} from '../lib/editorial-research';
import {researchRequest} from './editorial/data';
import ui from './research-actions.module.css';
export default function AnalysisVersions({id,onLoad}:{id:string;onLoad:(selection:ResearchSelection)=>void}){const dialog=useRef<HTMLDialogElement>(null),[versions,setVersions]=useState<DeskVersion[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){dialog.current?.showModal();setBusy(true);setError('');try{const data=await researchRequest<{versions:DeskVersion[]}>('/api/account/analysis-history?id='+id);setVersions(data.versions);}catch(e){setError(e instanceof Error?e.message:'No pudimos abrir las versiones.');}finally{setBusy(false);}}
 return <><button type="button" onClick={()=>void load()}><History size={16}/>Versiones guardadas</button><dialog ref={dialog} className={ui.dialog} aria-label="Versiones guardadas del análisis"><header><h2>Versiones guardadas</h2><button type="button" aria-label="Cerrar versiones guardadas" onClick={()=>dialog.current?.close()}><X size={20}/></button></header><p>Cargá los filtros de una versión. Para reemplazar el análisis, usá Actualizar análisis.</p>{busy&&<p role="status">Consultando versiones…</p>}{error&&<p role="status">{error}<button type="button" onClick={()=>void load()}>Reintentar</button></p>}<ol className={ui.versions}>{!busy&&versions.toReversed().map(v=><li key={v.revision}><div><strong>Versión {v.revision}</strong><small>{v.at?new Date(v.at).toLocaleString('es-AR'):'Fecha de esta versión no disponible'}</small></div><button type="button" onClick={()=>{onLoad(v.selection);dialog.current?.close();}}>Cargar filtros</button></li>)}</ol></dialog></>;
}
