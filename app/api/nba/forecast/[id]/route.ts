import {matchForecastFeed} from '../../../../../lib/match-forecast-feed';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params,headers={'Cache-Control':'private, no-store'};
 if(!/^(?:\d{10}|espn-\d{1,12})$/.test(id)||new URL(req.url).search)return Response.json({error:'Partido no válido.'},{status:400,headers});
 try{const result=await matchForecastFeed(id);return result?Response.json(result,{headers}):Response.json({error:'Partido no encontrado.'},{status:404,headers});}
 catch{return Response.json({error:'La previa no está disponible. Intentá nuevamente.'},{status:503,headers});}
}
