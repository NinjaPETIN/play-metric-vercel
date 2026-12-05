'use client';
import Link from 'next/link';
import {FlaskConical,Home,CalendarDays,Bookmark,MessagesSquare,Columns3} from 'lucide-react';
const sections=[{view:'explore',label:'Inicio',href:'/?view=explore',icon:Home},{view:'markets',label:'Laboratorio',href:'/?view=markets',icon:FlaskConical},{view:'calendar',label:'Jornada',href:'/?view=calendar',icon:CalendarDays},{view:'favorites',label:'Seguimiento',href:'/?view=favorites',icon:Bookmark},{view:'community',label:'Comunidad',href:'/comunidad',icon:MessagesSquare}];
export default function ProductNavigation({view,onCompare}:{view:string;onCompare:()=>void}){return <nav className="product-navigation" aria-label="Secciones de Statlane"><div>{sections.map(({view:id,label,href,icon:Icon})=><Link href={href} key={id} aria-current={view===id?'page':undefined}><Icon size={18}/><span>{label}</span></Link>)}</div><button type="button" className="product-compare" onClick={onCompare}><Columns3 size={18}/><span>Comparar</span></button></nav>;}
