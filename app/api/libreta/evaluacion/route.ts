import {cachedNbaRead} from '../../../../lib/read-cache';
import {loadDashboard} from '../../../../lib/provider';
import {evaluateNotebook} from '../../../../lib/notebook-evaluation';
export async function GET(request:Request){
 if(new URL(request.url).search)return Response.json({error:'Consulta no válida.'},{status:400});
 try{
  const evaluation=await cachedNbaRead('libreta:evaluation',async()=>{const data=await cachedNbaRead('libreta:history',()=>loadDashboard(undefined,'regular',true));return {...evaluateNotebook(data.players,data.teamGames,data.fetchedAt),dataStale:!!(data as {dataStale?:boolean}).dataStale};});
  return Response.json(evaluation,{headers:{'Cache-Control':'public, max-age=60'}});
 }catch{return Response.json({error:'La evaluación no está disponible. Volvé a intentar.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
