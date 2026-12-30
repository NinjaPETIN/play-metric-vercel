import {databaseClient} from '../../../../lib/database-env';
import {notebookInputs} from '../../../../lib/notebook-feed';
import {evaluateProspective,NotebookProspectiveStore} from '../../../../lib/notebook-prospective';
import {cachedNbaRead} from '../../../../lib/read-cache';
export const dynamic='force-dynamic';
export async function GET(){try{
 const result=await cachedNbaRead('libreta:prospective',async()=>{
  const [records,{data,calendar}]=await Promise.all([new NotebookProspectiveStore(databaseClient()).list(),notebookInputs()]);
  return evaluateProspective(records,data.players,calendar.games,data.teamGames,data.season);
 });
 return Response.json(result,{headers:{'Cache-Control':'no-store'}});
}catch{return Response.json({error:'No pudimos consultar el seguimiento prospectivo.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
