import Link from 'next/link';
import {ArrowLeft} from 'lucide-react';
import {AuthLogo} from '../app/auth-ui';
import styles from '../app/login/login.module.css';

export default function LoginShell({title,description,children}:{title:string;description:string;children:React.ReactNode}){
 return <div className={styles.shell}>
  <header className={styles.header}><AuthLogo/><Link className={styles.back} href="/" aria-label="Volver al inicio"><ArrowLeft size={18} aria-hidden="true"/><span>Volver al inicio</span></Link></header>
  <main className={styles.main} id="acceso"><section className={styles.card} aria-labelledby="login-title">
   <span className={styles.eyebrow}>TU CUENTA</span><h1 id="login-title">{title}</h1><p className={styles.description}>{description}</p>
   {children}
   <p className={styles.privacy}>Conocé cómo cuidamos tus datos en nuestra <Link href="/privacidad">Política de privacidad</Link>.</p>
  </section></main>
  <footer className={styles.footer}><span>NBA · Estadísticas en contexto</span><Link href="/privacidad">Privacidad</Link></footer>
 </div>;
}
