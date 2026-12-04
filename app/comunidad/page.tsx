import Community from '../../components/community';
import {requireChatGPTUser} from '../chatgpt-auth';
import {ensureSocialUser,readCommunity} from '../../lib/community-store';
import Link from 'next/link';
export const dynamic='force-dynamic';
export const metadata={title:'Comunidad · Statlane',description:'Perfiles, análisis y conversaciones de la comunidad de Statlane.'};
export default async function CommunityPage({searchParams}:{searchParams:Promise<{perfil?:string;tab?:string;canal?:string}>}){
 const user=await requireChatGPTUser('/comunidad'),q=await searchParams;
 let initial;try{await ensureSocialUser(user.userId,user.fullName??user.displayName);initial=await readCommunity(user.userId,{view:'feed'});}
 catch{};if(!initial)return <main style={{maxWidth:600,margin:'80px auto',padding:24}}><h1>Comunidad</h1><p>No pudimos abrir la comunidad en este momento.</p><Link href="/comunidad" className="button">Volver a intentar</Link><Link href="/" className="button subtle">Volver a Statlane</Link></main>;
 return <Community key={user.userId} initial={initial} initialHandle={typeof q.perfil==='string'?q.perfil:undefined} initialView={typeof q.tab==='string'?q.tab:undefined} initialChannel={q.canal==='nba'||q.canal==='ayuda'?q.canal:'general'}/>;
}
