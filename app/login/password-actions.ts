'use server';
import {cookies,headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {authClient} from '../../lib/supabase/server';
import {safeReturnPath} from '../../lib/auth-path';
import {authEmail,authRequestAllowed,claimRecoveryGrant,newPasswordError,recoveryCookie} from '../../lib/auth-protection';

export type PasswordState={email:string;error:string;sent:boolean;retry:boolean};
const initial=(email='',error='',sent=false,retry=false):PasswordState=>({email,error,sent,retry});
async function connection(){return process.env.VERCEL==='1'?((await headers()).get('x-vercel-forwarded-for')??'unknown').split(',')[0].trim():'local';}
export async function passwordLogin(_previous:PasswordState,form:FormData):Promise<PasswordState>{
 const email=authEmail(form.get('email')),password=form.get('password'),returnTo=safeReturnPath(String(form.get('return_to')??'/'));
 if(!email)return initial('','Ingresá un correo válido.');
 if(typeof password!=='string'||!password||password.length>128)return initial(email,'Ingresá tu contraseña.');
 try{
  if(!await authRequestAllowed(email,'password',await connection()))return initial(email,'Demasiados intentos. Esperá unos minutos o recuperá tu contraseña.');
  const client=await authClient(),{error}=await client.auth.signInWithPassword({email,password});
  if(error?.code==='email_not_confirmed')return initial(email,'Confirmá tu correo antes de ingresar. Revisá tu bandeja de entrada y spam.');
  if(error)return initial(email,error.status===429?'Esperá unos minutos antes de volver a intentar.':'El correo o la contraseña no son correctos. Podés recuperar tu contraseña si no la recordás.');
 }catch{return initial(email,'No pudimos completar el acceso. Intentá nuevamente en unos minutos.');}
 redirect(returnTo);
}
export async function requestPasswordReset(_previous:PasswordState,form:FormData):Promise<PasswordState>{
 const email=authEmail(form.get('email'));
 if(!email)return initial('','Ingresá un correo válido.');
 try{
  if(!process.env.APP_URL)return initial(email,'La recuperación no está disponible en este momento.');
  if(!await authRequestAllowed(email,'recovery',await connection()))return initial(email,'Esperá unos minutos antes de pedir otro enlace.');
  const callback=new URL('/auth/callback',process.env.APP_URL);callback.searchParams.set('flow','recovery');callback.searchParams.set('return_to',safeReturnPath(String(form.get('return_to')??'/')));
  const client=await authClient(),{error}=await client.auth.resetPasswordForEmail(email,{redirectTo:callback.toString()});
  if(error&&error.code!=='user_not_found')return initial(email,error.status===429?'Esperá unos minutos antes de pedir otro enlace.':'No pudimos enviar el enlace. Volvé a intentarlo en unos minutos.');
  // Same message for existing and unknown accounts.
  return initial(email,'',true);
 }catch{return initial(email,'No pudimos enviar el enlace. Volvé a intentarlo en unos minutos.');}
}
export async function saveNewPassword(_previous:PasswordState,form:FormData):Promise<PasswordState>{
 const password=form.get('password'),error=newPasswordError(password,form.get('confirmation'));
 if(error)return initial('',error);
 const returnTo=safeReturnPath(String(form.get('return_to')??'/'));let sessionsPending=false;
 try{
  const client=await authClient(),{data,error:sessionError}=await client.auth.getUser(),store=await cookies();
  if(sessionError||!data.user||!await claimRecoveryGrant(store.get(recoveryCookie)?.value,data.user.id))return initial('','El enlace venció o ya se usó. Solicitá uno nuevo para cambiar tu contraseña.',false,true);
  store.set(recoveryCookie,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/login',maxAge:0});
  const {error:updateError}=await client.auth.updateUser({password:password as string});
  if(updateError)return initial('',updateError.code==='same_password'?'Elegí una contraseña distinta y solicitá un nuevo enlace.':'No pudimos guardar la contraseña. Solicitá un nuevo enlace para volver a intentarlo.',false,true);
  try{const result=await client.auth.signOut({scope:'global'});sessionsPending=!!result.error;}catch{sessionsPending=true;}
 }catch{return initial('','No pudimos completar el cambio. Solicitá un nuevo enlace para volver a intentarlo.',false,true);}
 const destination=new URLSearchParams({method:'password',password:'updated',return_to:returnTo});
 if(sessionsPending)destination.set('sessions','pending');
 redirect('/login?'+destination);
}
