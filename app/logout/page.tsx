import Link from 'next/link';
import {LogOut} from 'lucide-react';
import {logout} from './action';
import LoginShell from '../../components/login-shell';
import styles from '../login/login.module.css';
export const metadata={title:'Cerrar sesión · Statlane',robots:{index:false,follow:false}};
export default function Logout(){return <LoginShell title="¿Querés cerrar sesión?" description="Tus favoritos y preferencias quedan guardados."><div className={styles.sessionActions}><form action={logout}><button className={styles.sessionPrimary} type="submit"><LogOut size={17} aria-hidden="true"/>Cerrar sesión</button></form><Link className={styles.sessionSecondary} href="/">Seguir explorando</Link></div></LoginShell>;}
