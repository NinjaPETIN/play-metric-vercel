import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {authClient} from '../../../lib/supabase/server';
import {safeReturnPath} from '../../../lib/auth-path';
import {issueRecoveryGrant,recoveryCookie,recoveryLifetime,oauthSignIn} from '../../../lib/auth-protection';
export async function GET(req:Request){
 const url=new URL(req.url),origin=process.env.APP_URL;
 if(!origin)return Response.json({error:'El acceso no está disponible.'},{status:503});
 const signup=url.searchParams.get('flow')==='signup',code=url.searchParams.get('code'),returnTo=safeReturnPath(url.searchParams.get('return_to'));let recovery=url.searchParams.get('flow')==='recovery';
 if(code&&code.length<=2048){
  try{
   const client=await authClient(),{data,error}=await client.auth.exchangeCodeForSession(code);
   const recoveryExchange='redirectType' in data&&data.redirectType==='recovery';
   recovery=recovery||recoveryExchange;
   if(!error&&data.user){
    if(recovery){
     if(!recoveryExchange)throw Error('Invalid recovery flow');
     const token=await issueRecoveryGrant(data.user.id);
     (await cookies()).set(recoveryCookie,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/login',maxAge:recoveryLifetime});
     const next=new URL('/login/nueva-contrasena',origin);next.searchParams.set('return_to',returnTo);return NextResponse.redirect(next);
    }
    if(signup){
     if(!data.user.email_confirmed_at)throw Error('Unconfirmed signup');
     try{await client.auth.signOut({scope:'local'});}catch{/* Local cookies are cleared even if the provider is unavailable. */}finally{
      // Confirmation validates the email; it must not become passwordless access.
      const store=await cookies(),host=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split('.')[0],name='sb-'+host+'-auth-token';
      for(const cookie of store.getAll())if(cookie.name===name||cookie.name.startsWith(name+'.'))store.set(cookie.name,'',{path:'/',maxAge:0,secure:process.env.NODE_ENV==='production',sameSite:'lax'});
     }
     const confirmed=new URL('/login',origin);confirmed.searchParams.set('registered','confirmed');confirmed.searchParams.set('return_to',returnTo);return NextResponse.redirect(confirmed);
    }
    const {data:verified,error:verificationError}=await client.auth.getClaims(data.session.access_token);
    if(verificationError||!oauthSignIn(verified?.claims)){
     await client.auth.signOut({scope:'local'});
     const passwordOnly=new URL('/login',origin);passwordOnly.searchParams.set('error','password_required');passwordOnly.searchParams.set('return_to',returnTo);return NextResponse.redirect(passwordOnly);
    }
    return NextResponse.redirect(new URL(returnTo,origin));
   }
  }catch{/* Expired, used or mismatched links receive a safe recovery path. */}
 }
 const failed=new URL(recovery?'/login/recuperar':signup?'/login/registro':'/login',origin);failed.searchParams.set('error',signup&&!recovery?'confirmation':'callback');failed.searchParams.set('return_to',returnTo);return NextResponse.redirect(failed);
}
