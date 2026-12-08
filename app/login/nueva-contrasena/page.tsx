import {cookies} from 'next/headers';
import Link from 'next/link';
import LoginShell from '../../../components/login-shell';
import {NewPassword} from '../../../components/password-access';
import {authClient} from '../../../lib/supabase/server';
import {recoveryCookie,recoveryGrantValid} from '../../../lib/auth-protection';
import {safeReturnPath} from '../../../lib/auth-path';
export const metadata={title:'Nueva contraseña · Statlane',robots:{index:false,follow:false}};
export default async function UpdatePassword({searchParams}:{searchParams:Promise<{return_to?:string}>}){
 const q=await searchParams,returnTo=safeReturnPath(q.return_to);let valid=false;
 try{const client=await authClient(),{data,error}=await client.auth.getUser();valid=!error&&!!data.user&&await recoveryGrantValid((await cookies()).get(recoveryCookie)?.value,data.user.id);}catch{}
 return <LoginShell title={valid?'Elegí tu nueva contraseña':'Necesitás un enlace válido'} description={valid?'Guardá una contraseña nueva para volver a ingresar.':'Por seguridad, abrí el enlace que enviamos a tu correo en este navegador.'}>
  {valid?<NewPassword returnTo={returnTo}/>:<Link className="auth-recovery-button" href={'/login/recuperar?return_to='+encodeURIComponent(returnTo)}>Pedir un nuevo enlace</Link>}
 </LoginShell>;
}
