'use client';
import BetaMetrics from './beta-metrics';
import LegalLinks from './legal-links';
import PrivacyControls from './privacy-controls';
import {useEffect,useRef} from 'react';
export default function SiteFooter(){
 const preferences=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const close=(event:PointerEvent)=>{if(preferences.current?.open&&event.target instanceof Node&&!preferences.current.contains(event.target))preferences.current.open=false;};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[]);
 return <footer className="site-footer" aria-label="Pie de Statlane"><span>© {new Date().getFullYear()} Statlane</span><nav aria-label="Ayuda y privacidad"><a href="/beta/prueba">Ayuda y comentarios</a><details ref={preferences} className="footer-preferences" onBlurCapture={event=>{if(event.relatedTarget instanceof Node&&!preferences.current?.contains(event.relatedTarget)&&preferences.current)preferences.current.open=false;}} onKeyDown={event=>{if(event.key==='Escape'&&preferences.current?.open){event.preventDefault();event.stopPropagation();preferences.current.open=false;preferences.current.querySelector('summary')?.focus();}}}><summary>Preferencias</summary><div><BetaMetrics/></div></details></nav><LegalLinks/><PrivacyControls/></footer>;
}
