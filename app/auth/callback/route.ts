import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {authClient} from '../../../lib/supabase/server';
import {safeReturnPath} from '../../../lib/auth-path';
import {issueRecoveryGrant,recoveryCookie,recoveryLifetime} from '../../../lib/auth-protection';
export async function GET(req:Request){
 const url=new URL(req.url),origin=process.env.APP_URL;
 if(!origin)return Response.json({error:'El acceso no está disponible.'},{status:503});
 const code=url.searchParams.get('code'),returnTo=safeReturnPath(url.searchParams.get('return_to'));let recovery=url.searchParams.get('flow')==='recovery';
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
    return NextResponse.redirect(new URL(returnTo,origin));
   }
  }catch{/* Expired, used or mismatched links receive a safe recovery path. */}
 }
 const failed=new URL(recovery?'/login/recuperar':'/login',origin);failed.searchParams.set('error','callback');failed.searchParams.set('return_to',returnTo);return NextResponse.redirect(failed);
}
