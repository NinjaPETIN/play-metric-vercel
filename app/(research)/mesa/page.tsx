import Mesa from '../../../components/editorial/mesa';
import {parseResearchSelection} from '../../../lib/editorial-research';
export const metadata={title:'Análisis del jugador · Statlane',robots:{index:false,follow:true}};
export default async function MesaPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams,q=new URLSearchParams(Object.entries(query).flatMap(([key,v])=>typeof v==='string'?[[key,v]]:[]));return <Mesa key={q.toString()} initial={parseResearchSelection(q)} initialBoard={/^[a-f0-9-]{36}$/.test(q.get('board')??'')?q.get('board')!:null}/>;}
