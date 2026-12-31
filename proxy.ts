import {createServerClient} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';
import {contentSecurityPolicy,ticketOcrAsset,ticketOcrPolicy} from './lib/content-security';
import {publicLiveRead} from './lib/live-refresh';
const enforce=true;
export async function proxy(request:NextRequest){
 if(ticketOcrAsset(request.nextUrl.pathname,request.method)){const response=NextResponse.next();response.headers.set('Content-Security-Policy',ticketOcrPolicy());response.headers.set('Cache-Control','public, max-age=0, must-revalidate');return response;}
 const nonce=Buffer.from(crypto.randomUUID()).toString('base64'),policy=contentSecurityPolicy(nonce,process.env.NODE_ENV!=='production'),forward=new Headers(request.headers);
 forward.set('x-nonce',nonce);forward.set('content-security-policy',policy);forward.set('x-statlane-path',request.nextUrl.pathname);
 const next=()=>NextResponse.next({request:{headers:forward}});let response=next();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url&&key&&!publicLiveRead(request.nextUrl.pathname,request.method)){const client=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll(values){values.forEach(({name,value})=>request.cookies.set(name,value));forward.set('cookie',request.headers.get('cookie')??'');response=next();values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});await client.auth.getClaims();}
 response.headers.set('Cache-Control','private, no-store');
 if(enforce)response.headers.set('Content-Security-Policy',policy);
 if(!enforce)response.headers.set('Content-Security-Policy-Report-Only',policy);
 return response;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico|fonts/|collector/|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)']};
