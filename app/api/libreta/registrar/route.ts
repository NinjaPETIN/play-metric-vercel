import {captureMatchForecasts} from '../../../../lib/match-forecast-feed';
import {collectorOnly} from '../../../../lib/service-access';
import {databaseClient} from '../../../../lib/database-env';
import {notebookFeed} from '../../../../lib/notebook-feed';
import {NotebookProspectiveStore} from '../../../../lib/notebook-prospective';
export const dynamic='force-dynamic';
export const maxDuration=120;
export async function POST(){
 const denied=await collectorOnly();if(denied)return denied;
 try{const feed=await notebookFeed(),result=await new NotebookProspectiveStore(databaseClient()).capture(feed.picks,feed.quality),previews=await captureMatchForecasts();return Response.json({...result,previews},{headers:{'Cache-Control':'no-store'}});}
 catch{return Response.json({error:'No se pudieron registrar las lecturas previas.'},{status:503});}
}
