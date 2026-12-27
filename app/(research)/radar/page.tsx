import {redirect} from 'next/navigation';
export const metadata={title:'Inicio · Statlane'};
export default async function RadarPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams,q=new URLSearchParams(Object.entries(query).flatMap(([key,value])=>typeof value==='string'?[[key,value]]:[]));if(q.size){if(!q.has('min'))q.set('min','5');redirect('/explorar?'+q);}redirect('/inicio');}
