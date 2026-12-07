import {cachedNbaRead} from '../../../../lib/read-cache';
import {readEspn} from '../../../../lib/espn-nba-read';
import {normalizePlayerInjuries} from '../../../../lib/player-injuries';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const headers={'Cache-Control':'public, max-age=60, s-maxage=60'};
 if(new URL(request.url).search)return Response.json({error:'Consulta no válida.'},{status:400});
 try{const result=await cachedNbaRead('player-injuries',async()=>({players:normalizePlayerInjuries(await readEspn('injuries')),fetchedAt:new Date().toISOString()}));return Response.json(result,{headers});}
 catch{return Response.json({error:'Reporte no disponible.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
