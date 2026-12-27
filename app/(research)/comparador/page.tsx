import PlayerBrowser from '../../../components/editorial/player-browser';
import Mesa from '../../../components/editorial/mesa';
import {parsePlayerBrowser} from '../../../lib/player-browser';
import {parseResearchSelection} from '../../../lib/editorial-research';
export const metadata={title:'Comparador de jugadores NBA · Statlane'};
export default async function ComparisonPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=await searchParams,q=new URLSearchParams(Object.entries(query).flatMap(([key,value])=>typeof value==='string'?[[key,value]]:[])),selection=parseResearchSelection(q);
 return selection.players.length?<Mesa key={q.toString()} initial={selection} initialBoard={null} comparisonFirst/>:<PlayerBrowser mode="comparison" initial={parsePlayerBrowser(q,'comparison')}/>;
}
