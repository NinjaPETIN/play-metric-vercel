'use client';
import WorkspaceLinks from './workspace-links';
export default function ProductNavigation({view}:{view:string;compareLocked?:boolean}){
 const path=view==='calendar'||view==='match'?'/jornada':view==='favorites'?'/seguimiento':view==='markets'||view==='player'||view==='team'?'/explorar':view==='blind'?'/a-ciegas':view==='community'?'/comunidad':'/inicio';
 return <WorkspaceLinks path={path} label="Secciones de Statlane" className="product-navigation"/>;
}
