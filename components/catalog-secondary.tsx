'use client';
import {useId,type ReactNode} from 'react';
import {useChartSelection} from './local-continuity';
export default function CatalogSecondary({children,selectionKey,action}:{children:ReactNode;selectionKey:string;action?:ReactNode}){
 const id=useId(),[saved,save]=useChartSelection('catalog-details:'+selectionKey),expanded=saved==='open';
 return <div className={'catalog-secondary'+(expanded?' is-expanded':'')}><div className="catalog-details-header"><button type="button" className="catalog-details-toggle" aria-expanded={expanded} aria-controls={id} onClick={()=>save(expanded?null:'open')}>{expanded?'Ocultar detalle':'Ver detalle y frecuencias'} <span aria-hidden="true">{expanded?'−':'+'}</span></button>{action}</div><div id={id} className="catalog-secondary-content" hidden={!expanded} inert={!expanded}>{children}</div></div>;
}
