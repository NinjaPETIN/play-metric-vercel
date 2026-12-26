import Radar from '../../../components/editorial/radar';
import {publicMetadata} from '../../../lib/site-metadata';
import {parsePlayerBrowser} from '../../../lib/player-browser';
export const metadata=publicMetadata('/radar','Radar · Statlane','Jugadores, tendencias y muestras de rendimiento NBA en un mismo panel.');
export default async function RadarPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const query=await searchParams,q=new URLSearchParams(Object.entries(query).flatMap(([k,v])=>typeof v==='string'?[[k,v]]:[]));return <Radar initial={parsePlayerBrowser(q,'radar')}/>;}
