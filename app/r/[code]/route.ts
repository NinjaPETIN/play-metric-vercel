import {ZodError} from 'zod';
import {getChatGPTUser} from '../../chatgpt-auth';
import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {AffiliateStore} from '../../../lib/affiliate-store';
import {affiliateCode,AffiliateError,REFERRAL_COOKIE,REFERRAL_DAYS} from '../../../lib/affiliate-types';
export async function GET(request:Request,{params}:{params:Promise<{code:string}>}){try{
 const code=affiliateCode((await params).code),store=new AffiliateStore(),p=await store.lookup(code);if(!p)throw new AffiliateError(404,'Código de referido no disponible.');
 const user=await getChatGPTUser();if(user&&(p.id===user.userId||await store.hasAttribution(user.userId)))return new NextResponse(null,{status:303,headers:{Location:'/afiliados','Cache-Control':'private, no-store'}});
 const response=new NextResponse(null,{status:303,headers:{Location:'/planes?referido='+encodeURIComponent(code)}}),jar=await cookies(),existing=jar.get(REFERRAL_COOKIE)?.value;
 // First valid referral wins for 30 days; prefetches must not attribute a visitor.
 if(!request.headers.get('next-router-prefetch')&&!/prefetch/i.test(request.headers.get('purpose')??'')){
  const previous=existing?await new AffiliateStore().lookup(existing).catch(()=>null):null;if(!previous)response.cookies.set(REFERRAL_COOKIE,code,{httpOnly:true,secure:process.env.VERCEL==='1'||new URL(request.url).protocol==='https:',sameSite:'lax',path:'/',maxAge:REFERRAL_DAYS*86400});
 }
 response.headers.set('Cache-Control','private, no-store');response.headers.set('X-Robots-Tag','noindex');response.headers.set('Referrer-Policy','same-origin');return response;
 }catch(error){return new Response(error instanceof AffiliateError?error.message:'Este código no está disponible. Volvé a Statlane e intentá nuevamente.',{status:error instanceof AffiliateError?error.status:error instanceof ZodError?400:503,headers:{'Cache-Control':'private, no-store','Content-Type':'text/plain; charset=utf-8','X-Robots-Tag':'noindex'}});}}
