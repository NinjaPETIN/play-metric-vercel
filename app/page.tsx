import {publicMetadata} from '../lib/site-metadata';
import {workspaceHome} from '../lib/workspace-store';
import {resolveHomeView} from '../lib/workspace-state';
import {profileFor} from '../lib/account-profile';
import WorkspaceDashboard from '../components/workspace-dashboard';
import {getChatGPTUser} from './chatgpt-auth';
import PublicLanding from '../components/public-landing/public-landing';
import {redirect} from 'next/navigation';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams;return {...publicMetadata('/','Statlane · Estadísticas NBA, contexto y comunidad','Explorá estadísticas NBA, compará jugadores, seguí resultados y compartí análisis con la comunidad de Statlane.'),...(Object.keys(query).length?{robots:{index:false,follow:true}}:{})};}
export default async function Page({searchParams}:{searchParams:Promise<{view?:string;[key:string]:string|string[]|undefined}>}){
 const [user,query]=await Promise.all([getChatGPTUser(),searchParams]);
 if (!user && Object.keys(query).length === 0) return <PublicLanding />;
 const [profile,home]=await Promise.all([user?profileFor(user):null,user?workspaceHome(user.userId).catch(()=>'explore' as const):Promise.resolve('explore' as const)]);
 const view=resolveHomeView(query,home);
 if(user&&Object.keys(query).length===0&&(view==='explore'||view==='markets'))redirect(view==='markets'?'/mesa':'/inicio');
 return <WorkspaceDashboard key={user?.userId??'guest'} accountScope={user?.userId??'guest'} initialView={view} user={user?{name:profile!.displayName}:null}/>;
}
