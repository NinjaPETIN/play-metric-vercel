import EmailLogin from '../../components/email-login';
import LoginShell from '../../components/login-shell';
import {PasswordLogin} from '../../components/password-access';
import Link from 'next/link';
import {safeReturnPath} from '../../lib/auth-path';
import {GoogleIcon} from '../auth-ui';
import styles from './login.module.css';
export const metadata={title:'Ingresar · Statlane',robots:{index:false,follow:false}};
export default async function Login({searchParams}:{searchParams:Promise<{return_to?:string;error?:string;method?:string;password?:string;sessions?:string}>}){
 const q=await searchParams,returnTo=safeReturnPath(q.return_to),password=q.method==='password';
 const configured=!!process.env.NEXT_PUBLIC_SUPABASE_URL&&!!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 const methodLink=(method:string)=>'/login?'+new URLSearchParams({method,return_to:returnTo});
 return <LoginShell title="Bienvenido a Statlane" description="Ingresá o creá tu cuenta gratis.">
  {q.error&&<p className="pm-auth-alert" role="alert">{q.error==='oauth'?'No pudimos iniciar el acceso con Google. Volvé a intentarlo o ingresá con tu correo.':'El enlace pudo vencer, haberse usado o abrirse en otro navegador. Pedí uno nuevo desde este navegador y abrilo acá, o continuá con Google.'}</p>}
  {q.sessions==='pending'&&<p className="pm-auth-alert" role="alert">La contraseña cambió, pero no pudimos cerrar las otras sesiones. Volvé a ingresar y cerrá las sesiones que tengas abiertas en otros dispositivos.</p>}
  {q.password==='updated'&&<p className="auth-success" role="status">Tu contraseña se actualizó. Ya podés ingresar con la nueva.</p>}
  {configured?<>
   <a className={styles.google} href={'/auth/google?return_to='+encodeURIComponent(returnTo)}><GoogleIcon/><span>Continuar con Google</span></a>
   <nav className="auth-methods" aria-label="Forma de acceso por correo"><Link href={methodLink('email')} aria-current={!password?'page':undefined}>Con enlace</Link><Link href={methodLink('password')} aria-current={password?'page':undefined}>Con contraseña</Link></nav>
   {password?<PasswordLogin returnTo={returnTo}/>:<><EmailLogin returnTo={returnTo}/><Link className="auth-text-link auth-return" href={'/login/recuperar?return_to='+encodeURIComponent(returnTo)}>¿Olvidaste tu contraseña?</Link></>}
  </>:<p className="pm-auth-alert" role="status">El acceso no está disponible en este momento. Intentá nuevamente más tarde.</p>}
  <p className={styles.note}>Si es tu primera vez, creamos tu cuenta gratuita al ingresar con Google o con un enlace.</p>
 </LoginShell>;
}
