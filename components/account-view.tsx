import AccountShell from './account-shell';
import AdminOverview from './admin-overview';
import CommercialPanel from './commercial-panel';
import {accountTier,paidPlans,membershipDetails} from '../lib/plan-catalog';
import type {AccountPlan} from '../lib/account-plan';
import type {CommercialRecord} from '../lib/commercial-settings';
import type {Promotion} from '../lib/pro-codes';
import Link from 'next/link';
import {ArrowUpRight,BookOpen,Check,CreditCard,FileText,LifeBuoy,ShieldCheck,UserRound,Users} from 'lucide-react';
import {ReadingControls} from './reading-preferences';
import AccountProfileForm from './account-profile-form';
import ProCodePanel from './pro-code-panel';
export default function AccountView({admin,profile,usage,commercial,codes,membership,legalReady}:{admin:boolean;profile:{displayName:string;email:string};usage:AccountPlan;commercial:CommercialRecord|null;codes:(Promotion&{id:string})[];membership:unknown;legalReady?:boolean}){
 const tier=accountTier(usage),planName=tier==='free'?'Gratis':paidPlans[tier].name,{expiresAt,permanent}=membershipDetails(membership);
 return <AccountShell admin={admin} name={profile.displayName}>
  {admin&&<AdminOverview/>}
  <div className="account-identity-preferences" aria-label="Perfil y preferencias">  <section id="datos-cuenta" className="billing-section account-panel"><header className="account-section-heading"><span className="account-section-icon"><UserRound size={20}/></span><div><span className="account-eyebrow">INFORMACIÓN PERSONAL</span><h2>Datos de la cuenta</h2></div></header><AccountProfileForm name={profile.displayName}/><dl><div><dt>Nombre</dt><dd>{profile.displayName}</dd></div><div><dt>Correo electrónico</dt><dd>{profile.email}</dd></div></dl><small>El nombre visible se guarda en Statlane. El correo se gestiona con tu proveedor de acceso.</small></section>  <section id="preferencias-cuenta" className="account-preferences"><ReadingControls/></section></div>
  <div className="account-personal-grid">
   <section id="mi-plan" className="billing-section account-panel account-plan-card"><header className="account-section-heading"><span className="account-section-icon"><CreditCard size={20}/></span><div><span className="account-eyebrow">TU ACCESO</span><h2>Plan actual</h2></div><span className={'account-tier-badge '+tier}>{admin?'ADMIN':planName}</span></header><div className="billing-plan"><strong>{admin?'Acceso de administrador':usage.plan==='pro'?'Statlane '+planName:'Plan gratuito'}</strong><span>{usage.plan==='pro'?<><Check size={14}/>Consultas ilimitadas</>:`${usage.remaining} de ${usage.limit} jugadores disponibles hoy`}</span></div>{usage.plan==='free'&&usage.limit!==null&&<div className="account-usage"><progress aria-label="Jugadores consultados hoy" value={Math.min(usage.used,usage.limit)} max={Math.max(1,usage.limit)}/><small>Se renuevan a las 00:00 de Argentina.</small></div>}{permanent&&<p>{planName} permanente. Sin vencimiento.</p>}{expiresAt&&!permanent&&<p>{planName} disponible hasta el {new Date(expiresAt).toLocaleDateString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})}.</p>}<Link className="button" href="/planes">Ver planes<ArrowUpRight size={15}/></Link></section>
   <section id="biblioteca-cuenta" className="billing-section account-panel account-library-card"><header className="account-section-heading"><span className="account-section-icon"><BookOpen size={20}/></span><div><span className="account-eyebrow">TU TRABAJO</span><h2>Biblioteca privada</h2></div></header><p>Escenarios, notas e informes en un solo lugar.</p><div className="account-library-items" aria-hidden="true"><span><FileText size={17}/>Notas</span><span><BookOpen size={17}/>Informes</span></div><Link className="button subtle" href="/elite">Abrir biblioteca Elite<ArrowUpRight size={15}/></Link></section>
  </div>
  <section id="afiliados-cuenta" className="billing-section account-panel account-affiliate-card"><div><header className="account-section-heading"><span className="account-section-icon"><Users size={20}/></span><div><span className="account-eyebrow">REFERIDOS Y COMISIONES</span><h2>Programa de afiliados</h2></div></header><p>70% del neto del primer pago para el tipster y 30% para Statlane.</p></div><Link className="button subtle" href="/afiliados">{admin?'Administrar afiliados y comisiones':'Mi panel de afiliados'}<ArrowUpRight size={15}/></Link></section>

  {commercial&&<CommercialPanel initial={commercial}/>}
  <ProCodePanel admin={admin} codes={codes}/>

  <section id="facturacion-cuenta" className="billing-section account-panel account-payment"><header className="account-section-heading"><span className="account-section-icon"><CreditCard size={20}/></span><div><span className="account-eyebrow">FACTURACIÓN</span><h2>Pagos y facturas</h2></div><span className="account-status-badge">Próximamente</span></header><p>La gestión de pagos y la facturación todavía no están habilitadas. No se realizan cobros desde esta sección.</p></section>
  {admin&&<section className="billing-section account-panel account-support"><header className="account-section-heading"><span className="account-section-icon"><LifeBuoy size={20}/></span><div><span className="account-eyebrow"><ShieldCheck size={12}/>SOLO ADMINISTRACIÓN</span><h2>Atención y derechos</h2></div></header>{legalReady===false&&<p className="account-notice">Identificación legal pendiente: definí responsable, domicilio y correo antes de cerrar la publicación legal.</p>}<Link className="button subtle" href="/admin/solicitudes">Revisar solicitudes de usuarios<ArrowUpRight size={15}/></Link></section>}
 </AccountShell>;
}
