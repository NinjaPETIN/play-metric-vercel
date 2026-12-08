import LoginShell from '../../../components/login-shell';
import {PasswordRecovery} from '../../../components/password-access';
import {safeReturnPath} from '../../../lib/auth-path';
export const metadata={title:'Recuperar contraseña · Statlane',robots:{index:false,follow:false}};
export default async function Recovery({searchParams}:{searchParams:Promise<{return_to?:string;error?:string}>}){
 const q=await searchParams;
 return <LoginShell title="Recuperá tu contraseña" description="Te enviamos un enlace para que puedas elegir una nueva contraseña.">
  {q.error&&<p className="pm-auth-alert" role="alert">El enlace venció, ya se usó o se abrió en otro navegador. Pedí uno nuevo y abrilo en este navegador.</p>}
  <PasswordRecovery returnTo={safeReturnPath(q.return_to)}/>
 </LoginShell>;
}
