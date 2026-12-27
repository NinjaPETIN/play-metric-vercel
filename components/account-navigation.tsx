'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {BarChart3,BookOpen,CreditCard,Gift,KeyRound,Settings,ShieldCheck,UserRound,Users,Ticket,ReceiptText} from 'lucide-react';
export default function AccountNavigation({admin}:{admin:boolean}){
 const [active,setActive]=useState(admin?'resumen-admin':'datos-cuenta');
 useEffect(()=>{
  const ids=['mi-plan','biblioteca-cuenta','preferencias-cuenta','datos-cuenta','activar-plan','facturacion-cuenta',...(admin?['resumen-admin','promociones','codigos-admin','estado-datos']:[])];
  const sync=()=>{const id=location.hash.slice(1);setActive(ids.includes(id)?id:admin?'resumen-admin':'datos-cuenta');};sync();window.addEventListener('hashchange',sync);
  const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.boundingClientRect.top-a.boundingClientRect.top);if(visible[0])setActive(visible[0].target.id);},{rootMargin:'-8% 0px -65% 0px',threshold:0});
  for(const id of ids){const element=document.getElementById(id);if(element)observer.observe(element);}
  return()=>{window.removeEventListener('hashchange',sync);observer.disconnect();};
 },[admin]);
 const general=[{id:'datos-cuenta',label:'Datos de mi cuenta',icon:UserRound},{id:'preferencias-cuenta',label:'Preferencias',icon:Settings},{id:'mi-plan',label:'Mi plan',icon:CreditCard},{id:'biblioteca-cuenta',label:'Biblioteca',icon:BookOpen},{id:'activar-plan',label:'Canjear código',icon:Ticket},{id:'facturacion-cuenta',label:'Pagos y facturas',icon:ReceiptText}];
 const management=[{id:'resumen-admin',label:'Resumen y métricas',icon:BarChart3},{id:'estado-datos',label:'Estado de los datos',icon:ShieldCheck},{id:'promociones',label:'Promociones',icon:Gift},{id:'codigos-admin',label:'Códigos de acceso',icon:KeyRound}];
 return <nav aria-label="Secciones de tu cuenta"><label className="account-mobile-navigation">Sección<select aria-label="Sección de la cuenta" value={active} onChange={e=>{const next=e.target.value;if(next==='/afiliados'){location.assign(next);return;}setActive(next);location.hash=next;}}>{admin&&<optgroup label="Administración">{management.map(({id,label})=><option key={id} value={id}>{label}</option>)}</optgroup>}<optgroup label="Mi cuenta">{general.map(({id,label})=><option key={id} value={id}>{label}</option>)}<option value="/afiliados">Afiliados</option></optgroup></select></label>{admin&&<div className="account-nav-group"><span>ADMINISTRACIÓN</span>{management.map(({id,label,icon:Icon})=><a href={'#'+id} key={id} aria-current={active===id?'location':undefined} onClick={()=>setActive(id)}><Icon size={17}/>{label}</a>)}</div>}<div className="account-nav-group"><span>MI CUENTA</span>{general.map(({id,label,icon:Icon})=><a href={'#'+id} key={id} aria-current={active===id?'location':undefined} onClick={()=>setActive(id)}><Icon size={17}/>{label}</a>)}<Link href="/afiliados"><Users size={17}/>Afiliados</Link></div></nav>;
}
