'use server';
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {authClient} from '../../lib/supabase/server';
import {safeReturnPath} from '../../lib/auth-path';
import {authEmail,authRequestAllowed} from '../../lib/auth-protection';
export type EmailState={sent:boolean;email:string;error:string};
export async function emailAccess(_previous:EmailState,form:FormData):Promise<EmailState>{
 const email=authEmail(form.get('email')),returnTo=safeReturnPath(String(form.get('return_to')??'/')),token=String(form.get('token')??'').trim(),verify=form.get('operation')==='verify';
 const fail=(error:string,sent=false)=>({sent,email:email??'',error});
 if(!email)return fail('Ingresá un correo válido.');
 if(!['send','verify'].includes(String(form.get('operation'))))return fail('Elegí cómo querés continuar.');
 if(verify&&!/^[0-9]{6,8}$/.test(token))return fail('Ingresá el código que recibiste.',true);
 const origin=process.env.APP_URL;if(!origin)return fail('El acceso por correo no está disponible.');
 try{
  const connection=process.env.VERCEL==='1'?((await headers()).get('x-vercel-forwarded-for')??'unknown').split(',')[0].trim():'local';
  if(!await authRequestAllowed(email,verify?'code':'email',connection))return fail('Esperá unos minutos antes de volver a intentar.',verify);
  const client=await authClient();
  if(verify){
   const {error}=await client.auth.verifyOtp({email,token,type:'email'});
   if(error)return fail('El código venció o no es válido. Revisá el correo o pedí otro enlace.',true);
  }else{
   const callback=new URL('/auth/callback',origin);callback.searchParams.set('return_to',returnTo);
   const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:callback.toString()}});
   if(error)return fail(error.status===429?'Esperá un momento antes de solicitar otro correo.':'No pudimos enviar el acceso. Intentá más tarde o continuá con Google.');
   return {sent:true,email,error:''};
  }
 }catch{return fail('No pudimos completar el acceso. Intentá nuevamente en unos minutos.',verify);}
 redirect(returnTo);
}
