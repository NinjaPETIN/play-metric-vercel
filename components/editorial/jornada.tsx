'use client';
import CalendarPanel from '../calendar-panel';
import ui from './workspace-pages.module.css';
export default function Jornada(){return <div className={ui.page} data-workspace-page="jornada"><header className={ui.heading}><div><span>NBA / CALENDARIO</span><h1>Partidos NBA</h1><p>Partidos, horarios y resultados · Hora de Argentina</p></div></header><CalendarPanel reload={0} workspace/></div>;}
