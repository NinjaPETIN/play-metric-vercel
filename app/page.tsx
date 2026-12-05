import {workspaceHome} from '../lib/workspace-store';
import {resolveHomeView} from '../lib/workspace-state';
import {profileFor} from '../lib/account-profile';
import Dashboard from './dashboard';
import {getChatGPTUser} from './chatgpt-auth';
import PublicLanding from '../components/public-landing/public-landing';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{view?:string;[key:string]:string|string[]|undefined}>}){
 const [user,query]=await Promise.all([getChatGPTUser(),searchParams]);
 if (!user && Object.keys(query).length === 0) return <PublicLanding />;
 const [profile,home]=await Promise.all([user?profileFor(user):null,user?workspaceHome(user.userId).catch(()=>'explore' as const):Promise.resolve('explore' as const)]);
 const view=resolveHomeView(query,home);
 // A section is a distinct workspace: query-only navigation must not reuse its previous view state.
 return <Dashboard key={(user?.userId??'guest')+':'+view} accountScope={user?.userId??'guest'} initialView={view} user={user?{name:profile!.displayName}:null}/>;
}
