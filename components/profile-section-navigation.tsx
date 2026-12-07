'use client';
import {useEffect,useState} from 'react';
const sections=[['perfil-tendencia','Resumen'],['perfil-investigar','Líneas y escenarios'],['perfil-cronologia','Cronología'],['perfil-tiro','Tiro y contexto'],['perfil-partidos','Partidos']] as const;
export default function ProfileSectionNavigation(){
 const [active,setActive]=useState<string>('perfil-tendencia');
 useEffect(()=>{
  const app=document.querySelector<HTMLElement>('.app.statlane-next.player-workspace'),header=app?.querySelector<HTMLElement>('.topbar');
  const measure=()=>{if(app&&header)app.style.setProperty('--profile-control-offset',Math.ceil(header.getBoundingClientRect().height+18)+'px');};measure();
  const resize=new ResizeObserver(measure);if(header)resize.observe(header);
  const restore=()=>{const hash=location.hash.slice(1);if(sections.some(([id])=>id===hash))setActive(hash);};restore();window.addEventListener('hashchange',restore);
  const observer=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>Math.abs(a.boundingClientRect.top)-Math.abs(b.boundingClientRect.top));if(visible[0])setActive(visible[0].target.id);},{rootMargin:'-20% 0px -60% 0px'});
  for(const [id] of sections){const section=document.getElementById(id);if(section)observer.observe(section);}
  return()=>{observer.disconnect();resize.disconnect();app?.style.removeProperty('--profile-control-offset');window.removeEventListener('hashchange',restore);};
 },[]);
 return <nav className="profile-section-nav" aria-label="Secciones del análisis">{sections.map(([id,label])=><a key={id} href={'#'+id} aria-current={active===id?'location':undefined} onClick={()=>setActive(id)}>{label}</a>)}</nav>;
}
