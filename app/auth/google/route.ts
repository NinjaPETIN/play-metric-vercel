import {NextResponse} from 'next/server';
import {authClient} from '../../../lib/supabase/server';
import {safeReturnPath} from '../../../lib/auth-path';
export async function GET(req:Request){
 const url=new URL(req.url),origin=process.env.APP_URL,returnTo=safeReturnPath(url.searchParams.get('return_to'));
 if(!origin)return Response.json({error:'El acceso con Google no está disponible.'},{status:503});
 try{
  const callback=new URL('/auth/callback',origin);callback.searchParams.set('return_to',returnTo);
  const client=await authClient(),{data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.toString()}});
  if(!error&&data.url)return NextResponse.redirect(data.url);
 }catch{/* Keep provider details private and preserve the requested destination. */}
 const failed=new URL('/login',origin);failed.searchParams.set('error','oauth');failed.searchParams.set('return_to',returnTo);return NextResponse.redirect(failed);
}
