'use client';
import {useActionState,useState,useEffect,useRef,type FormEvent,type ReactNode} from 'react';
import Link from 'next/link';
import {newPasswordError} from '../lib/password-policy';
import {Eye,EyeOff,ArrowRight,CheckCircle2} from 'lucide-react';
import {registerAccount} from '../app/login/registration-actions';
import {passwordLogin,requestPasswordReset,saveNewPassword} from '../app/login/password-actions';

function AuthError({message,children}:{message:string;children?:ReactNode}){const ref=useRef<HTMLParagraphElement>(null);useEffect(()=>{ref.current?.focus({preventScroll:true});ref.current?.scrollIntoView({block:'nearest'});},[message]);return <p ref={ref} className="pm-auth-alert" role="alert" tabIndex={-1}>{message}{children}</p>;}
function validatePasswordForm(event:FormEvent<HTMLFormElement>){const form=event.currentTarget,password=form.elements.namedItem('password'),confirmation=form.elements.namedItem('confirmation');if(!(password instanceof HTMLInputElement)||!(confirmation instanceof HTMLInputElement))return;password.setCustomValidity(password.value?newPasswordError(password.value,password.value):'');confirmation.setCustomValidity(confirmation.value&&password.value!==confirmation.value?'Las contraseñas no coinciden.':'');}
const initial={email:'',error:'',sent:false,retry:false};
const query=(returnTo:string)=>'?return_to='+encodeURIComponent(returnTo);
function PasswordField({confirmation=false,newAccount=false}:{confirmation?:boolean;newAccount?:boolean}){
 const [visible,setVisible]=useState(false),label=confirmation?(newAccount?'Confirmá la contraseña':'Confirmá la nueva contraseña'):'Contraseña';
 return <label>{label}<span className="password-input"><input name={confirmation?'confirmation':'password'} type={visible?'text':'password'} autoComplete={confirmation||newAccount?'new-password':'current-password'} minLength={newAccount?12:undefined} maxLength={newAccount||confirmation?72:128} required/><button type="button" aria-label={(visible?'Ocultar ':'Mostrar ')+(confirmation?'confirmación de contraseña':'contraseña')} aria-pressed={visible} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={18} aria-hidden="true"/>:<Eye size={18} aria-hidden="true"/>}</button></span></label>;
}
export function PasswordLogin({returnTo}:{returnTo:string}){
 const [state,action,pending]=useActionState(passwordLogin,initial);
 return <div className="email-login password-login"><div className="email-divider"><span>con tu contraseña</span></div><form action={action}>
  <input type="hidden" name="return_to" value={returnTo}/>
  <label>Correo electrónico<input type="email" name="email" autoComplete="email" placeholder="nombre@ejemplo.com" maxLength={254} required defaultValue={state.email}/></label>
  <PasswordField/>
  <Link className="auth-text-link" href={'/login/recuperar'+query(returnTo)}>¿Olvidaste tu contraseña?</Link>
  {state.error&&<AuthError message={state.error}/>}
  <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Ingresando…':<>Ingresar<ArrowRight size={18} aria-hidden="true"/></>}</button>
 </form></div>;
}
export function PasswordRecovery({returnTo}:{returnTo:string}){
 const [state,action,pending]=useActionState(requestPasswordReset,initial);
 return <div className="email-login password-recovery"><form action={action}>
  <input type="hidden" name="return_to" value={returnTo}/>
  <label>Correo electrónico<input type="email" name="email" autoComplete="email" placeholder="nombre@ejemplo.com" maxLength={254} required defaultValue={state.email}/></label>
  {state.sent&&<div className="auth-success" role="status"><CheckCircle2 size={20} aria-hidden="true"/><p>Si existe una cuenta con ese correo, recibirás un enlace para cambiar tu contraseña. Revisá también spam y abrilo en este navegador.</p></div>}
  {state.error&&<AuthError message={state.error}/>}
  <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Enviando…':state.sent?'Enviar otro enlace':'Enviar enlace de recuperación'}</button>
 </form><Link className="auth-text-link auth-return" href={'/login?method=password&return_to='+encodeURIComponent(returnTo)}>Volver a ingresar</Link></div>;
}
function NewPasswordField(){
 const [visible,setVisible]=useState(false);
 return <label>Nueva contraseña<span className="password-input"><input name="password" type={visible?'text':'password'} autoComplete="new-password" minLength={12} maxLength={72} aria-describedby="password-guidance" required/><button type="button" aria-label={visible?'Ocultar nueva contraseña':'Mostrar nueva contraseña'} aria-pressed={visible} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={18} aria-hidden="true"/>:<Eye size={18} aria-hidden="true"/>}</button></span></label>;
}
export function NewPassword({returnTo}:{returnTo:string}){
 const [state,action,pending]=useActionState(saveNewPassword,initial);
 return <div className="email-login password-recovery"><form action={action} onInput={validatePasswordForm}>
  <input type="hidden" name="return_to" value={returnTo}/>
  <NewPasswordField/><p className="pm-auth-note" id="password-guidance">Usá entre 12 y 72 caracteres. Podés elegir una frase larga que recuerdes.</p><PasswordField confirmation/>
  {state.error&&<AuthError message={state.error}>{state.retry&&<Link href={'/login/recuperar'+query(returnTo)}>Pedir otro enlace</Link>}</AuthError>}
  <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Guardando…':'Guardar nueva contraseña'}</button>
 </form></div>;
}

export function PasswordRegistration({returnTo}:{returnTo:string}){
 const [reset,setReset]=useState({key:0,email:''});
 return <RegistrationForm key={reset.key} returnTo={returnTo} email={reset.email} onReset={email=>setReset(old=>({key:old.key+1,email}))}/>;
}
function RegistrationForm({returnTo,email,onReset}:{returnTo:string;email:string;onReset:(email:string)=>void}){
 const [state,action,pending]=useActionState(registerAccount,{...initial,email});
 return <div className="email-login password-registration"><div className="email-divider"><span>o registrate con tu correo</span></div>
  {state.sent?<>
   <div className="auth-success" role="status"><CheckCircle2 size={20} aria-hidden="true"/><p>Revisá tu correo y spam para confirmar la cuenta. Abrí la confirmación en este navegador. Si ese correo ya estaba registrado, ingresá con tu contraseña o recuperala.</p></div>
   <Link className="auth-recovery-button" href={'/login?return_to='+encodeURIComponent(returnTo)}>Ir a ingresar</Link>
   <button className="button subtle auth-registration-retry" type="button" onClick={()=>onReset(state.email)}>Volver al formulario</button>
  </>:<form action={action} onInput={validatePasswordForm}>
   <input type="hidden" name="return_to" value={returnTo}/>
   <label>Correo electrónico<input name="email" type="email" autoComplete="email" placeholder="nombre@ejemplo.com" maxLength={254} required defaultValue={state.email}/></label>
   <PasswordField newAccount/><p className="pm-auth-note">Usá entre 12 y 72 caracteres. Podés elegir una frase larga que recuerdes.</p><PasswordField confirmation newAccount/>
   {state.error&&<AuthError message={state.error}/>}
   <button className="pm-auth-primary" type="submit" disabled={pending}>{pending?'Creando cuenta…':<>Crear cuenta<ArrowRight size={18} aria-hidden="true"/></>}</button>
  </form>}
 </div>;
}
