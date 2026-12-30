'use client';
import Link from 'next/link';
import {House,UsersRound,CalendarDays,BookOpen,Bookmark,MessagesSquare} from 'lucide-react';
import {primaryWorkspaces,workspaceSection} from '../lib/workspace-navigation';
const icons={home:House,players:UsersRound,calendar:CalendarDays,notebook:BookOpen,following:Bookmark,community:MessagesSquare};
export const workspaceDestinations=primaryWorkspaces.map(item=>({...item,icon:icons[item.icon]}));
export default function WorkspaceLinks({path,label='Herramientas de Statlane',className=''}:{path:string;label?:string;className?:string}){
 const active=workspaceSection(path);
 return <nav className={'sl-workspace-links '+className} aria-label={label}>{workspaceDestinations.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={active===href?'page':undefined}><Icon size={17} aria-hidden="true"/><span>{label}</span></Link>)}</nav>;
}
