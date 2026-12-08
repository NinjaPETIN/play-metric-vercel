'use client';
import {useActionState,useState} from 'react';
import Link from 'next/link';
import {Eye,EyeOff,ArrowRight,CheckCircle2} from 'lucide-react';
import {passwordLogin,requestPasswordReset,saveNewPassword} from '../app/login/password-actions';

const initial={email:'',error:'',sent:false,retry:false};
const query=(returnTo:string)=>'?return_to='+encodeURIComponent(returnTo);
function PasswordField({confirmation=false}:{confirmation?:boolean}){
 const [visible,setVisible]=useState(false),label=confirmation?'Confirmá la nueva contraseña':'Contraseña';
 return <label>{label}<span className="password-input"><input name={confirmation?'confirmation':'password'} type={visible?'text':'password'} autoComplete={confirmation?'new-password':'current-password'} maxLength={confirmation?72:128} required/><button type="button" aria-label={(visible?'Ocultar ':'Mostrar ')+(confirmation?'confirmación de contraseña':'contraseña')} aria-pressed={visible} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={18} aria-hidden="true"/>:<Eye size={18} aria-hidden="true"/>}</button></span></label>;
}
export function PasswordLogin({returnTo}:{returnTo:string}){
 const [state,action,pending]=useActionState(passwordLogin,initial);
 return <div className="email-login password-login"><div className="email-divider"><span>con tu contraseña</span></div><form action={action}>
  <input type="hidden" name="return_to" value={returnTo}/>
  <label>Correo electrónico<input type="email" name="email" autoComplete="email" placeholder="nombre@ejemplo.com" maxLength={254} required defaultValue={state.email}/></label>
  <PasswordField/>
  <Link className="auth-text-link" href={'/login/recuperar'+query(returnTo)}>¿Olvidaste tu contraseña?</Link>
  {state.error&&<p className="pm-auth-alert" role="alert">{state.error}</p>}
  <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Ingresando…':<>Ingresar<ArrowRight size={18} aria-hidden="true"/></>}</button>
 </form></div>;
}
export function PasswordRecovery({returnTo}:{returnTo:string}){
 const [state,action,pending]=useActionState(requestPasswordReset,initial);
 return <div className="email-login password-recovery"><form action={action}>
  <input type="hidden" name="return_to" value={returnTo}/>
  <label>Correo electrónico<input type="email" name="email" autoComplete="email" placeholder="nombre@ejemplo.com" maxLength={254} required defaultValue={state.email}/></label>
  {state.sent&&<div className="auth-success" role="status"><CheckCircle2 size={20} aria-hidden="true"/><p>Si existe una cuenta con ese correo, recibirás un enlace para cambiar tu contraseña. Revisá también spam y abrilo en este navegador.</p></div>}
  {state.error&&<p className="pm-auth-alert" role="alert">{state.error}</p>}
  <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Enviando…':state.sent?'Enviar otro enlace':'Enviar enlace de recuperación'}</button>
 </form><Link className="auth-text-link auth-return" href={'/login?method=password&return_to='+encodeURIComponent(returnTo)}>Volver a ingresar</Link></div>;
}
function NewPasswordField(){
 const [visible,setVisible]=useState(false);
 return <label>Nueva contraseña<span className="password-input"><input name="password" type={visible?'text':'password'} autoComplete="new-password" minLength={12} maxLength={72} aria-describedby="password-guidance" required/><button type="button" aria-label={visible?'Ocultar nueva contraseña':'Mostrar nueva contraseña'} aria-pressed={visible} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={18} aria-hidden="true"/>:<Eye size={18} aria-hidden="true"/>}</button></span></label>;
}
export function NewPassword({returnTo}:{returnTo:string}){
 const [state,action,pending]=useActionState(saveNewPassword,initial);
 return <div className="email-login password-recovery"><form action={action}>
  <input type="hidden" name="return_to" value={returnTo}/>
  <NewPasswordField/><p className="pm-auth-note" id="password-guidance">Usá entre 12 y 72 caracteres. Podés elegir una frase larga que recuerdes.</p><PasswordField confirmation/>
  {state.error&&<p className="pm-auth-alert" role="alert">{state.error} {state.retry&&<Link href={'/login/recuperar'+query(returnTo)}>Pedir otro enlace</Link>}</p>}
  <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Guardando…':'Guardar nueva contraseña'}</button>
 </form></div>;
}
