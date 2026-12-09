'use server';
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {authClient} from '../../lib/supabase/server';
import {safeReturnPath} from '../../lib/auth-path';
import {authEmail,authRequestAllowed,newPasswordError} from '../../lib/auth-protection';
import type {PasswordState} from './password-actions';

export async function registerAccount(_previous:PasswordState,form:FormData):Promise<PasswordState>{
 const email=authEmail(form.get('email')),password=form.get('password'),returnTo=safeReturnPath(String(form.get('return_to')??'/'));
 const result=(error='',sent=false):PasswordState=>({email:email??'',error,sent,retry:false});
 if(!email)return result('Ingresá un correo válido.');
 const invalid=newPasswordError(password,form.get('confirmation'));if(invalid)return result(invalid);
 try{
  const origin=process.env.APP_URL;if(!origin)return result('El registro no está disponible en este momento.');
  const connection=process.env.VERCEL==='1'?((await headers()).get('x-vercel-forwarded-for')??'unknown').split(',')[0].trim():'local';
  if(!await authRequestAllowed(email,'signup',connection))return result('Esperá unos minutos antes de volver a intentar el registro.');
  const callback=new URL('/auth/callback',origin);callback.searchParams.set('flow','signup');callback.searchParams.set('return_to',returnTo);
  const client=await authClient(),{data,error}=await client.auth.signUp({email,password:password as string,options:{emailRedirectTo:callback.toString()}});
  if(error){
   // An existing account is never modified or disclosed by the registration form.
   if(error.code==='user_already_exists'||error.code==='email_exists')return result('',true);
   if(error.status===429)return result('Esperá unos minutos antes de volver a intentar el registro.');
   if(error.code==='weak_password')return result('Elegí una contraseña más segura. Combiná mayúsculas, minúsculas, números y símbolos.');
   return result('No pudimos completar el registro. Volvé a intentarlo en unos minutos.');
  }
  if(!data.user)return result('No pudimos completar el registro. Volvé a intentarlo en unos minutos.');
  if(!data.session)return result('',true);
 }catch{return result('No pudimos completar el registro. Volvé a intentarlo en unos minutos.');}
 // Only a signup performed with the submitted password can arrive here.
 redirect(returnTo);
}
