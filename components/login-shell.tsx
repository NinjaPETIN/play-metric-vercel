import LegalLinks from './legal-links';
import PrivacyControls from './privacy-controls';
import Link from 'next/link';
import {ThemeToggle} from './workspace-theme';
import {ArrowLeft} from 'lucide-react';
import {AuthLogo} from '../app/auth-ui';
import styles from '../app/login/login.module.css';

export default function LoginShell({title,description,children}:{title:string;description:string;children:React.ReactNode}){
 return <div className={styles.shell} data-access-workspace>
  <header className={styles.header}><AuthLogo/><nav className={styles.navigation} aria-label="Explorar Statlane"><Link href="/explorar">Estadísticas</Link><Link href="/?view=calendar">Partidos</Link><Link href="/planes">Planes</Link></nav><ThemeToggle/><Link className={styles.back} href="/" aria-label="Volver al inicio"><ArrowLeft size={18} aria-hidden="true"/><span>Volver al inicio</span></Link></header>
  <main className={styles.main} id="acceso"><div className={styles.intro}><span className={styles.eyebrow}>TU PRÓXIMA LECTURA EMPIEZA ACÁ</span><h2>Los números.<br/>Tu perspectiva.</h2><p>Seguí a tus jugadores. Explorá cada partido. Encontrá tu propia lectura del juego.</p><div className={styles.introTags}><span>Estadísticas NBA</span><span>Mapas de tiro</span><span>Comunidad</span></div><Link href="/radar">Explorar la plataforma <span aria-hidden="true">↗</span></Link></div><svg className={styles.court} viewBox="0 0 1440 720" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth="1.5"><path d="M-80 80H1520V640H-80Z M720 80V640"/><circle cx="720" cy="360" r="85"/><path d="M-80 240H150V480H-80 M1520 240H1290V480H1520 M150 240A120 120 0 0 1 150 480 M1290 240A120 120 0 0 0 1290 480 M-80 130A270 270 0 0 1 -80 590 M1520 130A270 270 0 0 0 1520 590"/></g></svg><section data-craft-reveal="access" className={styles.card} aria-labelledby="login-title">
   <div className={styles.cardBrand}><AuthLogo/></div><h1 id="login-title">{title}</h1><p className={styles.description}>{description}</p>
   {children}
   <p className={styles.privacy}>Conocé cómo cuidamos tus datos en nuestra <Link href="/privacidad">Política de privacidad</Link>.</p>
  </section></main>
  <footer className={styles.footer}><span>NBA · Estadísticas en contexto</span><LegalLinks/><PrivacyControls/></footer>
 </div>;
}
