'use client';
import Link from 'next/link';
import {workspaceDestinations} from './workspace-links';
import {workspaceSection} from '../lib/workspace-navigation';
export default function WorkspaceMobileNavigation({path}:{path:string;chatAvailable?:boolean}){
 const active=workspaceSection(path);
 return <nav className="workspace-mobile-navigation" aria-label="Navegación de experiencias">{workspaceDestinations.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={active===href?'page':undefined}><Icon size={20} aria-hidden="true"/><span>{label}</span></Link>)}</nav>;
}
