import LegalLinks from './legal-links';
import PrivacyControls from './privacy-controls';
import Link from 'next/link';
import {ThemeToggle} from './workspace-theme';
import {AuthLogo} from '../app/auth-ui';
import {ArrowLeft,ArrowUpRight,LogOut,ShieldCheck,UserRound} from 'lucide-react';
import type {ReactNode} from 'react';
import AccountNavigation from './account-navigation';
import WorkspaceMobileNavigation from './workspace-mobile-navigation';
export default function AccountShell({admin,name,children}:{admin:boolean;name:string;children:ReactNode}){
 return <main className={'billing-page account-studio'+(admin?' is-admin':'')}><a className="account-skip" href="#contenido-cuenta">Ir al contenido de la cuenta</a><aside className="account-sidebar"><AuthLogo className="account-logo"/><div className="account-sidebar-identity"><span aria-hidden="true">{name.charAt(0).toUpperCase()}</span><div><strong>{name}</strong><small>{admin?<><ShieldCheck size={12}/>Administrador</>:'Cuenta Statlane'}</small></div></div><div className="account-workspace-links"><Link href="/radar">Radar</Link><Link href="/explorar">Jugadores</Link><Link href="/jornada">Jornada</Link></div><AccountNavigation admin={admin}/><div className="account-sidebar-bottom"><Link className="account-sidebar-back" href="/radar"><ArrowLeft size={17}/>Volver a Statlane</Link><a className="account-sidebar-logout" href="/logout?return_to=%2F" target="_top"><LogOut size={16}/>Cerrar sesión</a></div></aside><div className="billing-content account-content" id="contenido-cuenta"><header className="account-page-heading"><div><span className="account-eyebrow">{admin?<><ShieldCheck size={14}/>ADMINISTRACIÓN</>:'MI CUENTA'}</span><h1>{admin?'Centro de control':'Mi cuenta'}</h1><p>{admin?'Actividad, accesos y estado de la plataforma.':'Tu plan, tus datos y tus herramientas.'}</p></div><div className="account-heading-actions"><ThemeToggle/><Link href="/perfil" className="button subtle" aria-label="Mi perfil social" title="Mi perfil social"><UserRound size={16}/><span className="account-profile-label">Mi perfil social</span><ArrowUpRight size={14}/></Link></div></header>{children}<footer className="legal-footer"><LegalLinks/><PrivacyControls/></footer></div><WorkspaceMobileNavigation path="/cuenta"/></main>;
}
