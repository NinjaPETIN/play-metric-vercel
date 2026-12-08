import EmailLogin from '../../components/email-login';
import Link from 'next/link';
import {ArrowLeft} from 'lucide-react';
import {safeReturnPath} from '../../lib/auth-path';
import {AuthLogo,GoogleIcon} from '../auth-ui';
import styles from './login.module.css';

export const metadata={title:'Ingresar · Statlane',robots:{index:false,follow:false}};

export default async function Login({searchParams}:{searchParams:Promise<{return_to?:string;error?:string}>}){
 const q=await searchParams,returnTo=safeReturnPath(q.return_to);
 const configured=!!process.env.NEXT_PUBLIC_SUPABASE_URL&&!!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 return <div className={styles.shell}>
  <header className={styles.header}>
   <AuthLogo/>
   <Link className={styles.back} href="/" aria-label="Volver al inicio"><ArrowLeft size={18} aria-hidden="true"/><span>Volver al inicio</span></Link>
  </header>
  <main className={styles.main} id="acceso">
   <section className={styles.card} aria-labelledby="login-title">
    <span className={styles.eyebrow}>TU CUENTA</span>
    <h1 id="login-title">Bienvenido a Statlane</h1>
    <p className={styles.description}>Ingresá o creá tu cuenta gratis.</p>
    {q.error&&<p className="pm-auth-alert" role="alert">El enlace pudo vencer, haberse usado o abrirse en otro navegador. Pedí uno nuevo desde este navegador y abrilo acá, o continuá con Google.</p>}
    {configured?<>
     <a className={styles.google} href={'/auth/google?return_to='+encodeURIComponent(returnTo)}><GoogleIcon/><span>Continuar con Google</span></a>
     <EmailLogin returnTo={returnTo}/>
    </>:<p className="pm-auth-alert" role="status">El acceso no está disponible en este momento. Intentá nuevamente más tarde.</p>}
    <p className={styles.note}>Si es tu primera vez, creamos tu cuenta gratuita.</p>
    <p className={styles.privacy}>Conocé cómo cuidamos tus datos en nuestra <Link href="/privacidad">Política de privacidad</Link>.</p>
   </section>
  </main>
  <footer className={styles.footer}><span>NBA · Estadísticas en contexto</span><Link href="/privacidad">Privacidad</Link></footer>
 </div>;
}
