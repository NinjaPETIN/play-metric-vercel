import {cachedNbaRead,forceNbaRead} from '../../../lib/read-cache';
import {notebookFeed} from '../../../lib/notebook-feed';
export async function GET(request:Request){
 if(new URL(request.url).search)return Response.json({error:'Consulta no válida.'},{status:400});
 try{return Response.json(await cachedNbaRead('libreta:feed',notebookFeed,forceNbaRead(request)),{headers:{'Cache-Control':'public, max-age=30'}});}
 catch{return Response.json({error:'No pudimos actualizar las selecciones. Volvé a intentar.'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
