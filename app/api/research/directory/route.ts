import {cachedNbaRead} from '../../../../lib/read-cache';
import {loadDashboard} from '../../../../lib/provider';
export async function GET(){try{const data=await cachedNbaRead('research:directory',async()=>{const source=await loadDashboard(undefined,'regular',true);return {players:source.players.map(p=>({id:p.id,name:p.name})),seasons:source.seasons};});return Response.json(data,{headers:{'Cache-Control':'public, max-age=60'}});}catch{return Response.json({error:'No pudimos cargar el directorio de jugadores.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
