import Link from 'next/link';
import LoginShell from '../../../components/login-shell';
import {PasswordRegistration} from '../../../components/password-access';
import {GoogleIcon} from '../../auth-ui';
import {safeReturnPath} from '../../../lib/auth-path';
import styles from '../login.module.css';

export const metadata={title:'Crear cuenta · Statlane',robots:{index:false,follow:false}};
export default async function Register({searchParams}:{searchParams:Promise<{return_to?:string;error?:string}>}){
 const q=await searchParams,returnTo=safeReturnPath(q.return_to),configured=!!process.env.NEXT_PUBLIC_SUPABASE_URL&&!!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 return <LoginShell title="Creá tu cuenta" description="Empezá a explorar Statlane con tu correo y una contraseña.">
  {q.error&&<p className="pm-auth-alert" role="alert">El enlace de confirmación venció, ya se usó o se abrió en otro navegador. Completá el registro otra vez con el mismo correo para pedir uno nuevo.</p>}
  {configured?<><a className={styles.google} href={'/auth/google?return_to='+encodeURIComponent(returnTo)}><GoogleIcon/><span>Continuar con Google</span></a><PasswordRegistration returnTo={returnTo}/></>:<p className="pm-auth-alert" role="status">El registro no está disponible en este momento. Volvé a intentarlo más tarde.</p>}
  <p className="registration-terms">Al crear tu cuenta, aceptás los <Link href="/terminos">términos de uso</Link> y podés consultar cómo tratamos tus datos en <Link href="/privacidad">Privacidad</Link>.</p>
  <Link className="auth-text-link auth-return" href={'/login?return_to='+encodeURIComponent(returnTo)}>¿Ya tenés cuenta? Ingresar</Link>
 </LoginShell>;
}
