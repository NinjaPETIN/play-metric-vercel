'use client';
import {useEffect} from 'react';
import {useProfileReading} from './analysis-experience';
const sections=[['perfil-tendencia','Resumen'],['perfil-muestras','Comparar muestras'],['perfil-investigar','Líneas y escenarios'],['perfil-cronologia','Cronología'],['perfil-tiro','Tiro y contexto'],['perfil-partidos','Partidos']] as const;
export default function ProfileSectionNavigation(){
 const reading=useProfileReading(),active=reading?.section??'perfil-tendencia';
 useEffect(()=>{const app=document.querySelector<HTMLElement>('.app.statlane-next.player-workspace'),header=app?.querySelector<HTMLElement>('.topbar');const measure=()=>{if(app&&header)app.style.setProperty('--profile-control-offset',Math.ceil(header.getBoundingClientRect().height+18)+'px');};measure();const resize=new ResizeObserver(measure);if(header)resize.observe(header);return()=>{resize.disconnect();app?.style.removeProperty('--profile-control-offset');};},[]);
 return <nav className="profile-section-nav" aria-label="Secciones del análisis">{sections.map(([id,label])=><a key={id} href={'#'+id} aria-current={active===id?'location':undefined}>{label}</a>)}</nav>;
}
