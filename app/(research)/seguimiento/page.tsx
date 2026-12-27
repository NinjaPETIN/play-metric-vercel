import Following from '../../../components/editorial/following';
export const metadata={title:'Tu seguimiento NBA · Statlane',robots:{index:false,follow:true}};
export default async function FollowingPage({searchParams}:{searchParams:Promise<{tab?:string}>}){const q=await searchParams;return <Following initialTab={q.tab}/>;}
