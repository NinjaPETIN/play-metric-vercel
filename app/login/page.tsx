import Link from 'next/link';
import LoginShell from '../../components/login-shell';
import {PasswordLogin} from '../../components/password-access';
import {safeReturnPath} from '../../lib/auth-path';
import {GoogleIcon} from '../auth-ui';
import styles from './login.module.css';
export const metadata={title:'Ingresar · Statlane',robots:{index:false,follow:false}};
export default async function Login({searchParams}:{searchParams:Promise<{return_to?:string;error?:string;password?:string;sessions?:string;registered?:string}>}){
 const q=await searchParams,returnTo=safeReturnPath(q.return_to);
 const configured=!!process.env.NEXT_PUBLIC_SUPABASE_URL&&!!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 return <LoginShell title="Bienvenido a Statlane" description="Ingresá o creá tu cuenta gratis.">
  {q.error&&<p className="pm-auth-alert" role="alert">{q.error==='oauth'?'No pudimos iniciar el acceso con Google. Volvé a intentarlo o ingresá con tu correo y contraseña.':'Ingresá con tu correo y contraseña. Si no recordás tu contraseña o todavía no tenés una, podés recuperarla desde abajo.'}</p>}
  {q.registered==='confirmed'&&<p className="auth-success" role="status">Tu correo quedó confirmado. Ya podés ingresar con tu correo y contraseña.</p>}
  {q.sessions==='pending'&&<p className="pm-auth-alert" role="alert">La contraseña cambió, pero no pudimos cerrar las otras sesiones. Volvé a ingresar y cerrá las sesiones que tengas abiertas en otros dispositivos.</p>}
  {q.password==='updated'&&<p className="auth-success" role="status">Tu contraseña se actualizó. Ya podés ingresar con la nueva.</p>}
  {configured?<>
   <a className={styles.google} href={'/auth/google?return_to='+encodeURIComponent(returnTo)}><GoogleIcon/><span>Continuar con Google</span></a>
   <PasswordLogin returnTo={returnTo}/>
  </>:<p className="pm-auth-alert" role="status">El acceso no está disponible en este momento. Intentá nuevamente más tarde.</p>}
  <p className={styles.note}>¿Todavía no tenés cuenta?</p><Link className="auth-text-link" href={'/login/registro?return_to='+encodeURIComponent(returnTo)}>Crear cuenta con correo y contraseña</Link>
 </LoginShell>;
}
