import ResearchCatalog from '../../../components/editorial/catalog';
import {parsePlayerBrowser} from '../../../lib/player-browser';
export const metadata={title:'Jugadores y estadísticas · Statlane'};
export default async function ExplorePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams,q=new URLSearchParams(Object.entries(query).flatMap(([k,v])=>typeof v==='string'?[[k,v]]:[]));return <ResearchCatalog initial={parsePlayerBrowser(q,'catalog')} initialDirectory={q.get('tab')??'jugadores'}/>;}
