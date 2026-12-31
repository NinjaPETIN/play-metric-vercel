'use client';
import {useEffect,useRef} from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {usePathname} from 'next/navigation';
import {ArrowUpRight,ChevronDown,UserRound} from 'lucide-react';
import type {PlanTier} from '../lib/plan-catalog';
import WorkspaceSearch from './workspace-search';
import WorkspaceActivity from './workspace-activity';
import {useContinuityScope} from './local-continuity';
import BrandWordmark from './brand-wordmark';
import WorkspaceLinks from './workspace-links';
import {ThemeToggle} from './workspace-theme';
import {PresentationSettings} from './presentation-preferences';
import ui from './product-header.module.css';
const ChatDock=dynamic(()=>import('./community-chat-dock'),{ssr:false});
export default function ProductHeader({name=null,path,chat=false,accountScope='guest',tier}:{name?:string|null;path?:string;chat?:boolean;accountScope?:string;tier?:PlanTier}){
 const continuityScope=useContinuityScope(),activityScope=accountScope==='guest'?continuityScope:accountScope,pathname=usePathname(),active=path??pathname??'/inicio',menu=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{menu.current?.removeAttribute('open');},[active]);
 useEffect(()=>{const outside=(event:PointerEvent)=>{if(menu.current?.open&&!menu.current.contains(event.target as Node))menu.current.open=false;};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 return <header className={ui.header} data-product-header><div className={ui.top}>
  <Link href="/inicio" className={ui.brand} aria-label="Statlane, inicio" data-seasonal-logo><BrandWordmark/></Link>
  <div className={ui.search}><WorkspaceSearch/></div><div className={ui.actions}><ThemeToggle/>{name&&<WorkspaceActivity key={activityScope} scope={activityScope}/>}{chat&&<ChatDock key={accountScope} accountScope={accountScope} authenticated={!!name} launcherMode="inline"/>}<details ref={menu} className={ui.account} onClick={event=>{if(event.target instanceof Element&&event.target.closest('a[href]'))event.currentTarget.open=false;}} onKeyDown={event=>{if(event.key==='Escape'&&menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}><summary aria-label="Abrir menú de cuenta"><span className={ui.avatar}>{name?name.charAt(0).toUpperCase():<UserRound size={17}/>}</span><span className={ui.name}>{name?.split(' ')[0]??'Mi cuenta'}</span>{tier&&tier!=='free'&&<small>{tier==='elite'?'Elite':'Pro'}</small>}<ChevronDown size={13}/></summary><div><header><strong>{name??'Tu cuenta Statlane'}</strong><span>{name?'Tu espacio personal':'Estadísticas, contexto y comunidad'}</span></header>{!name&&<Link href={'/login?return_to='+encodeURIComponent(active)}>Ingresar / Crear cuenta<ArrowUpRight size={15}/></Link>}<Link href="/cuenta" aria-label="Mi cuenta">Mi cuenta<ArrowUpRight size={15}/></Link><Link href="/continuar">Continuar análisis</Link><Link href="/perfil">Mi perfil social</Link>{chat&&<button className={ui.chatMenu} onClick={()=>{if(menu.current)menu.current.open=false;window.dispatchEvent(new Event('statlane:open-chat'));}}>Chat de comunidad</button>}<Link href="/explorar">Todas las estadísticas</Link><button type="button" className={ui.menuButton} onClick={()=>{if(menu.current)menu.current.open=false;window.dispatchEvent(new Event('statlane:open-presentation'));}}>Lectura y colores</button><Link href="/planes">Planes y beneficios</Link><Link href="/ayuda" aria-label="Ayuda y soporte">Ayuda y soporte</Link><Link href="/" aria-label="Volver al inicio">Volver al inicio</Link>{name&&<Link href="/logout" className={ui.logout}>Cerrar sesión</Link>}</div></details></div>
 </div><WorkspaceLinks path={active}/><PresentationSettings hideTrigger/></header>;
}
