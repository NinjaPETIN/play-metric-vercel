'use client';
import {useEffect,useRef,useState,useSyncExternalStore,useId} from 'react';
import Link from 'next/link';
import {trackBeta} from '../lib/beta-events';
import {metricsAllowed,privacyChosen,privacySubscribe,savePrivacy} from '../lib/privacy-preferences';
const server=()=>false;
const client=()=>true;
const hydrationSubscribe=()=>()=>{};

export function UsageMeasurement(){
 useEffect(()=>{
  const visit=()=>trackBeta('visit');visit();
  const click=(event:MouseEvent)=>{const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;if(!link)return;const url=new URL(link.href,location.href);if(url.origin===location.origin&&['/login','/login/registro'].includes(url.pathname))trackBeta('signup_click');};
  document.addEventListener('click',click);window.addEventListener('pm:metrics:changed',visit);
  return()=>{document.removeEventListener('click',click);window.removeEventListener('pm:metrics:changed',visit);};
 },[]);
 return null;
}
export default function PrivacyControls(){
 const hydrated=useSyncExternalStore(hydrationSubscribe,client,server);const titleId=useId();const chosen=useSyncExternalStore(privacySubscribe,privacyChosen,server),enabled=useSyncExternalStore(privacySubscribe,metricsAllowed,server);
 const dialog=useRef<HTMLDialogElement>(null);const [optional,setOptional]=useState(false),[error,setError]=useState(''),[open,setOpen]=useState(false);
 function save(value:boolean){if(!savePrivacy(value)){setError('La elección se aplicó en esta sesión, pero tu navegador no permite conservarla. Revisá el almacenamiento del sitio antes de recargar.');return;}setError('');dialog.current?.close();}
 return <div className="privacy-controls">
  {!chosen&&<section className="privacy-inline-notice" aria-label="Privacidad y cookies"><div><strong>Tu privacidad, vos elegís.</strong><p>Usamos almacenamiento para el acceso y tus preferencias. Las métricas de uso son opcionales y empiezan desactivadas. <Link href="/cookies">Ver detalles</Link></p></div><div><button type="button" className="button subtle" disabled={!hydrated} onClick={()=>save(false)}>Solo necesarias</button><button type="button" className="button" disabled={!hydrated} onClick={()=>save(true)}>Permitir métricas</button></div></section>}
  <button type="button" className="privacy-settings-link" disabled={!hydrated} onClick={()=>{setOptional(enabled);setError('');dialog.current?.showModal();setOpen(true);}}>Cookies y privacidad</button>
  <dialog onClose={()=>setOpen(false)} ref={dialog} className="privacy-dialog" aria-labelledby={titleId}><header><h2 id={titleId}>Preferencias de privacidad</h2><button type="button" className="button subtle" aria-label="Cerrar preferencias de privacidad" onClick={()=>dialog.current?.close()}>Cerrar</button></header><p>Podés cambiar esta elección en cualquier momento. Rechazar las métricas no limita las funciones de Statlane.</p><label className="privacy-choice"><span><strong>Acceso y preferencias</strong><small>Sesión, seguridad y opciones que elegís guardar.</small></span><input type="checkbox" checked disabled aria-label="Acceso y preferencias, siempre activas"/></label><label className="privacy-choice"><span><strong>Métricas opcionales</strong><small>Ayudan a medir el uso, los tiempos de carga, la respuesta y la estabilidad visual, sin enviar tu correo, nombre ni búsquedas en estos eventos.</small></span><input type="checkbox" checked={optional} onChange={e=>setOptional(e.target.checked)} aria-label="Permitir métricas opcionales"/></label><p>Al desactivarlas se borra el identificador local y se dejan de enviar eventos nuevos. <Link href="/privacidad#medicion">Más información</Link>.</p><div className="privacy-dialog-actions"><button type="button" className="button subtle" onClick={()=>save(false)}>Rechazar métricas</button><button type="button" className="button" onClick={()=>save(optional)}>Guardar preferencias</button></div>{error&&<p role="alert">{error}</p>}</dialog>
  {error&&!open&&<p role="alert">{error}</p>}
 </div>;
}
