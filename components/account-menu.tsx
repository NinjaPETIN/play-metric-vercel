'use client';
import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Bookmark,BookOpen,Settings,LogOut,X,UserRound,MessagesSquare,ArrowUpRight,ChevronRight,Sparkles,Users} from 'lucide-react';
import {ReadingControls} from './reading-preferences';
import {accountTier} from '../lib/plan-catalog';
import type {AccountPlan} from '../lib/account-plan';
export default function AccountMenu({name,onPreferences}:{name:string;onPreferences:()=>void}){
 const [open,setOpen]=useState(false),[guide,setGuide]=useState(false),[usage,setUsage]=useState<AccountPlan|null>(null),[top,setTop]=useState(64);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),dialog=useRef<HTMLElement>(null),keyboardOpen=useRef(false),panelId=useId(),guideId=useId();
 useEffect(()=>{let active=true;const refresh=()=>{fetch('/api/account/usage',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{if(active)setUsage(d as AccountPlan);}).catch(()=>{if(active)setUsage(null);});};refresh();window.addEventListener('pm:usage',refresh);window.addEventListener('focus',refresh);const timer=setInterval(refresh,60000);return()=>{active=false;clearInterval(timer);window.removeEventListener('pm:usage',refresh);window.removeEventListener('focus',refresh);};},[]);
 useLayoutEffect(()=>{if(!open)return;const place=()=>setTop(Math.max(12,Math.min((trigger.current?.getBoundingClientRect().bottom??52)+12,innerHeight-160)));place();window.addEventListener('resize',place);return()=>window.removeEventListener('resize',place);},[open]);
 useEffect(()=>{if(!open)return;if(keyboardOpen.current)panel.current?.querySelector<HTMLElement>('[data-account-action]')?.focus();const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target)&&!panel.current?.contains(e.target))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
 useEffect(()=>{if(guide)dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();},[guide]);
 const close=()=>{setOpen(false);trigger.current?.focus();};
 const closeGuide=()=>{setGuide(false);trigger.current?.focus();};
 const elite=usage&&accountTier(usage)==='elite';
 const plan=elite?'Statlane Elite':usage?.plan==='pro'?'Statlane Pro':usage?'Cuenta gratuita':'Tu cuenta';
 const quota=usage?usage.plan==='pro'?'Consultas ilimitadas':`${usage.remaining} de ${usage.limit} jugadores disponibles hoy`:'Consultando usos…';
 return <div className="account-menu" ref={root} onBlurCapture={event=>{if(open&&event.relatedTarget instanceof Node&&!root.current?.contains(event.relatedTarget)&&!panel.current?.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{
  if(event.key==='Escape'){event.stopPropagation();setGuide(false);close();return;}
  if(event.target===trigger.current&&['ArrowDown','ArrowUp'].includes(event.key)&&!open){event.preventDefault();keyboardOpen.current=true;setOpen(true);return;}
  if(!open||!['ArrowDown','ArrowUp','Home','End'].includes(event.key)||(event.target as Element).closest('input,select,textarea,summary'))return;
  const items=Array.from(panel.current?.querySelectorAll<HTMLElement>('[data-account-action]')??[]);if(!items.length)return;
  event.preventDefault();const index=items.indexOf(document.activeElement as HTMLElement);items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
 }}>
 <a className="header-usage" href="/cuenta" aria-label={usage?.plan==='pro'?'Plan Pro: usos ilimitados':usage?`${usage.remaining} usos restantes hoy`:'Consultar mis usos'}><span className="header-usage-ticks" aria-hidden="true">{Array.from({length:5},(_,i)=><i key={i} className={usage&&(usage.plan==='pro'||i<(usage.remaining??0))?'available':''}/>)}</span><span>{usage?.plan==='pro'?'Ilimitados':usage?`${usage.remaining} usos hoy`:'Usos: —'}</span></a>
 <a className="header-pro" href="/planes">{elite?'Elite':usage?.plan==='pro'?'Pro':'Conocer Pro'}</a>
 <button ref={trigger} type="button" className="user" title={name} aria-label="Abrir menú de cuenta" aria-haspopup="dialog" aria-expanded={open} aria-controls={open?panelId:undefined} onClick={event=>{keyboardOpen.current=event.detail===0;setOpen(v=>!v);}}>{name[0]?.toUpperCase()??'P'}</button>
 {open&&createPortal(<div className="account-menu-panel account-popover" id={panelId} ref={panel} role="dialog" aria-modal="false" aria-label="Opciones de cuenta" style={{top,maxHeight:`calc(100dvh - ${top+12}px)`}}>
  <header className="account-popover-header"><span className="account-menu-avatar" aria-hidden="true">{name[0]?.toUpperCase()??'P'}</span><div className="account-menu-identity"><strong>{name}</strong><small>Tu espacio en Statlane</small></div><button type="button" className="account-menu-close" aria-label="Cerrar menú de cuenta" onClick={close}><X size={18}/></button></header>
  <section className="account-menu-plan" aria-label="Tu plan"><div><span><Sparkles size={14}/>{plan}</span><small role="status">{quota}</small></div><a data-account-action href="/planes" aria-label={usage?.plan==='pro'?'Ver mi plan':'Conocer Pro'}>{usage?.plan==='pro'?'Ver plan':'Conocer Pro'}<ArrowUpRight size={15}/></a></section>
  <nav className="account-menu-links" aria-label="Cuenta y comunidad"><a data-account-action href="/elite"><span className="account-menu-icon"><BookOpen size={18}/></span><span>Biblioteca Elite</span><ChevronRight size={15}/></a>
   <a data-account-action href="/perfil"><span className="account-menu-icon"><UserRound size={18}/></span><span>Mi perfil social</span><ChevronRight size={15}/></a>
   <a data-account-action href="/comunidad"><span className="account-menu-icon"><MessagesSquare size={18}/></span><span>Comunidad y chat</span><ChevronRight size={15}/></a>
   <a data-account-action href="/afiliados"><span className="account-menu-icon"><Users size={18}/></span><span>Programa de afiliados</span><ChevronRight size={15}/></a>
   <a data-account-action href="/cuenta"><span className="account-menu-icon"><Bookmark size={18}/></span><span>Administrar suscripción</span><ChevronRight size={15}/></a>
   <button data-account-action type="button" onClick={()=>{setOpen(false);setGuide(true);}}><span className="account-menu-icon"><BookOpen size={18}/></span><span>Guía rápida</span><ChevronRight size={15}/></button>
   <button data-account-action type="button" onClick={()=>{close();onPreferences();}}><span className="account-menu-icon"><Settings size={18}/></span><span>Cuenta y metodología</span><ChevronRight size={15}/></button>
  </nav>
  <ReadingControls compact/>
  <footer><a data-account-action className="account-menu-signout" href="/logout?return_to=%2F" target="_top"><LogOut size={17}/>Cerrar sesión</a></footer>
 </div>,document.body)}
 {guide&&createPortal(<div className="modal-backdrop account-guide-backdrop" onClick={closeGuide}><section ref={dialog} className="modal account-guide" role="dialog" aria-modal="true" aria-labelledby={guideId} onClick={event=>event.stopPropagation()} onKeyDown={event=>{if(event.key==='Tab'){event.preventDefault();dialog.current?.querySelector('button')?.focus();}}}><button type="button" className="icon modal-close" aria-label="Cerrar guía" onClick={closeGuide}><X size={19}/></button><h2 id={guideId}>Tu guía de Statlane</h2><ol><li><b>Encontrá un jugador.</b> Buscá por nombre o desplegá su equipo en el menú lateral.</li><li><b>Elegí el historial.</b> Cambiá temporada, competición y rival desde su perfil.</li><li><b>Ajustá el valor.</b> Elegí la estadística y la condición “más” o “menos”. Verde indica que se cumple, rojo que no y gris que iguala el valor.</li><li><b>Revisá la muestra.</b> Compará los últimos partidos y minutos jugados antes de interpretar la frecuencia.</li></ol><p>El plan gratuito permite consultar 5 jugadores distintos por día. Volver a un perfil ya consultado no consume otro uso. Los usos se renuevan a las 00:00 de Argentina.</p><p>Los planes disponibles y su estado se muestran en la página de planes.</p></section></div>,document.body)}
 </div>;
}
