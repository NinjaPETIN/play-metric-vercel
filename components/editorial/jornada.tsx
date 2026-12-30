'use client';
import CalendarPanel from '../calendar-panel';
import Link from 'next/link';
import {BookOpen,ArrowUpRight} from 'lucide-react';
import ui from './workspace-pages.module.css';
export default function Jornada(){return <div className={ui.page} data-workspace-page="jornada"><header className={ui.heading}><div><span>NBA / CALENDARIO</span><h1>Partidos NBA</h1><p>Partidos, horarios y resultados · Hora de Argentina</p></div><Link className={ui.button} href="/libreta"><BookOpen size={17}/> La libreta <ArrowUpRight size={15}/></Link></header><CalendarPanel reload={0} workspace/></div>;}
