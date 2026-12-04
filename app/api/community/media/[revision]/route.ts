import {getChatGPTUser} from '../../../../chatgpt-auth';
import {readSocialMedia} from '../../../../../lib/community-store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(_req:Request,{params}:{params:Promise<{revision:string}>}){
 const headers={'Cache-Control':'private, no-store',Vary:'Cookie'};
 try{
  const {revision}=await params;
  if(!/^[a-f0-9]{64}$/.test(revision))return new Response(null,{status:404,headers});
  const user=await getChatGPTUser();if(!user)return new Response(null,{status:401,headers});
  const media=await readSocialMedia(user.userId,revision);if(!media)return new Response(null,{status:404,headers});
  return new Response(new Uint8Array(media),{headers:{'Content-Type':'image/webp','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=300',Vary:'Cookie',ETag:'"'+revision+'"'}});
 }catch{return new Response(null,{status:503,headers});}
}
