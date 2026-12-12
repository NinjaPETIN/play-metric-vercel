'use client';
import Image from 'next/image';
import Link from 'next/link';
import {ThemeToggle} from '../workspace-theme';
import {Menu} from 'lucide-react';
import LandingContent from './landing-content';
import styles from './public-landing.module.css';
const navigation=[['Estadísticas','#plataforma'],['Partidos','#en-vivo'],['Planes','#planes'],['Comunidad','#comunidad']] as const;
export default function PublicLanding(){return <div className={styles.page} data-public-workspace>
<a className={styles.skip} href="#contenido">Saltar al contenido</a>
<header className={styles.header}><div className={styles.nav}><Link data-seasonal-logo className={styles.brand} href="/" aria-label="Statlane, inicio"><Image src="/statlane-mark.svg" alt="" width={26} height={30}/>STATLANE</Link><nav className={styles.desktopNav} aria-label="Navegación de la portada">{navigation.map(([name,href])=><a key={href} href={href}>{name}</a>)}</nav><div className={styles.headerActions}><Link className={styles.secondary} href="/login?return_to=%2F%3Fview%3Dexplore">Ingresar</Link><Link className={styles.primary} href="/?view=markets">Explorar estadísticas</Link></div><ThemeToggle/><details className={styles.mobileMenu} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}}><summary aria-label="Abrir menú de la portada"><Menu size={22}/></summary><nav aria-label="Menú móvil de la portada" onClick={e=>{if((e.target as HTMLElement).closest('a'))e.currentTarget.closest('details')?.removeAttribute('open');}}>{navigation.map(([name,href])=><a key={href} href={href}>{name}</a>)}<Link href="/login?return_to=%2F%3Fview%3Dexplore">Ingresar</Link></nav></details></div></header>
<main id="contenido"><LandingContent/></main></div>;}
