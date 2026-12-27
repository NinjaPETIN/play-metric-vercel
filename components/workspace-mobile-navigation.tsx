'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {ChartNoAxesColumn,UsersRound,CalendarDays,Menu,X,Bookmark,Columns3,PanelsTopLeft,ScanEye,MessagesSquare,UserRound,LifeBuoy} from 'lucide-react';
const ui={navigation:'workspace-mobile-navigation',dialog:'workspace-more-dialog'};
export default function WorkspaceMobileNavigation({path,chatAvailable=false}:{path:string;chatAvailable?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),[open,setOpen]=useState(false);
 function close(){dialog.current?.close();setOpen(false);}
 const primary=[{href:'/radar',label:'Radar',icon:ChartNoAxesColumn},{href:'/explorar',label:'Jugadores',icon:UsersRound},{href:'/jornada',label:'Jornada',icon:CalendarDays}];
 const more=[{href:'/seguimiento',label:'Seguimiento',icon:Bookmark},{href:'/comparador',label:'Comparador',icon:Columns3},{href:'/mesa',label:'Mesa de análisis',icon:PanelsTopLeft},{href:'/a-ciegas',label:'Análisis a ciegas',icon:ScanEye},{href:'/comunidad',label:'Comunidad',icon:MessagesSquare},{href:'/cuenta',label:'Mi cuenta',icon:UserRound},{href:'/ayuda',label:'Ayuda y soporte',icon:LifeBuoy}];
 return <><nav className={ui.navigation} aria-label="Navegación de experiencias">{primary.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={path===href?'page':undefined}><Icon size={20}/><span>{label}</span></Link>)}<button aria-label="Más secciones" aria-haspopup="dialog" aria-expanded={open} data-active={more.some(item=>path===item.href)} onClick={()=>{dialog.current?.showModal();setOpen(true);}}><Menu size={20}/><span>Más</span></button></nav><dialog ref={dialog} className={ui.dialog} aria-label="Más secciones de Statlane" onClose={()=>setOpen(false)}><header><h2>Tu espacio NBA</h2><button aria-label="Cerrar más secciones" onClick={close}><X size={20}/></button></header><div>{more.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={path===href?'page':undefined} onClick={close}><Icon size={20}/><span>{label}</span></Link>)}{chatAvailable?<button onClick={()=>{close();requestAnimationFrame(()=>window.dispatchEvent(new Event('statlane:open-chat')));}}><MessagesSquare size={20}/>Chat de comunidad</button>:<Link href="/comunidad?tab=chat" onClick={close}><MessagesSquare size={20}/>Chat de comunidad</Link>}</div></dialog></>;
}
