'use client';
import Link from 'next/link';
import {ChartNoAxesColumn,UsersRound,CalendarDays,Bookmark,MessagesSquare,PanelsTopLeft,Columns3,ScanEye} from 'lucide-react';
export const workspaceDestinations=[
 {href:'/radar',label:'Radar',icon:ChartNoAxesColumn},{href:'/explorar',label:'Jugadores',icon:UsersRound},
 {href:'/jornada',label:'Jornada',icon:CalendarDays},{href:'/seguimiento',label:'Seguimiento',icon:Bookmark},
 {href:'/comunidad',label:'Comunidad',icon:MessagesSquare},{href:'/mesa',label:'Mesa de análisis',icon:PanelsTopLeft},
 {href:'/comparador',label:'Comparador',icon:Columns3},{href:'/a-ciegas',label:'A ciegas',icon:ScanEye},
];
export default function WorkspaceLinks({path,label='Herramientas de Statlane',className=''}:{path:string;label?:string;className?:string}){
 return <nav className={'sl-workspace-links '+className} aria-label={label}>{workspaceDestinations.map(({href,label,icon:Icon},index)=><Link key={href} href={href} data-secondary={index>=5||undefined} aria-current={path===href?'page':undefined}><Icon size={17} aria-hidden="true"/><span>{label}</span></Link>)}</nav>;
}
