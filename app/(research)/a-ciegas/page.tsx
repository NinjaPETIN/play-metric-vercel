import {redirect} from 'next/navigation';
export const metadata={title:'Revisar análisis · Statlane',robots:{index:false,follow:true}};
export default async function LegacyReview({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const values=await searchParams,q=new URLSearchParams(Object.entries(values).flatMap(([key,value])=>typeof value==='string'?[[key,value]]:[]));redirect('/seguimiento/revisar'+(q.size?'?'+q:''));}
