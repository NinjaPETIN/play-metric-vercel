import {attachReadingReviews} from '../../../../lib/reading-reviews';
export const maxDuration=60;
import {notebookAction} from '../../../../lib/notebook-action';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {PlanError} from '../../../../lib/account-plan';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {databaseClient} from '../../../../lib/database-env';
import {NotebookStore} from '../../../../lib/notebook-store';
import {notebookFeed,notebookInputs} from '../../../../lib/notebook-feed';
import {currentNotebookEstimate,notebookUpdates,settleNotebook,withNotebookReference} from '../../../../lib/notebook';
import {cachedNbaRead} from '../../../../lib/read-cache';
import {loadDashboard} from '../../../../lib/provider';
import {rankTeamDefense} from '../../../../lib/team-defense';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(e:unknown)=>reply({error:e instanceof PlanError?e.message:'No pudimos actualizar tu libreta.'},e instanceof PlanError?e.status:503);
async function actor(){const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para guardar tus selecciones.');await accountRequestBudget(user.userId,'references');return user;}
export async function GET(){try{
 const user=await actor(),rows=await new NotebookStore(databaseClient()).list(user.userId);
 if(!rows.length)return reply({rows:[]});
 const inputs=await notebookInputs(),{data,calendar,injuries,quality}=inputs;
 const defense=rankTeamDefense(data.teamGames,data.players);
 const seasons=await Promise.all([...new Set(rows.map(row=>row.pick.season))].map(async season=>{
  try{return {season,data:season===data.season?data:await cachedNbaRead('libreta:history:'+season,()=>loadDashboard(season,'regular',true))};}
  catch{return {season,data:null};}
 }));
 const enriched=rows.map(row=>{const source=seasons.find(s=>s.season===row.pick.season)?.data,fixture=calendar.games.find(g=>g.id===row.pick.game.id),latest=currentNotebookEstimate(row.pick,data.players.find(p=>p.id===row.pick.player.id),fixture,defense);return {...row,verification:quality.status==='ready'&&injuries?'ready':'unverified',result:settleNotebook(row.pick,source?.players??[],calendar.games,source?.teamGames??[]),changes:notebookUpdates(row.pick,latest??undefined,fixture,injuries?.players??null),current:latest};});return reply({rows:await attachReadingReviews(user.userId,enriched as import('../../../../lib/notebook').NotebookSaved[],inputs,seasons)});
}catch(e){return fail(e);}}
export async function POST(request:Request){try{
 const user=await actor(),input=notebookAction.safeParse(await accountJson(request));
 if(!input.success)throw new PlanError(400,'Selección no válida.');
 const store=new NotebookStore(databaseClient());
 if(input.data.action==='pin'){await store.pin(user.userId,input.data.id,input.data.pinned);return reply({pinned:input.data.pinned});}
 if(input.data.action==='remove'){await store.remove(user.userId,input.data.id);return reply({removed:input.data.id});}
 const feed=await cachedNbaRead('libreta:feed',notebookFeed),pick=feed.picks.find(p=>p.id===input.data.id);
 if(feed.dataStale)throw new PlanError(503,'Esperá a que se actualicen los datos antes de guardar esta selección.');
 if(!pick||Date.parse(pick.game.startsAt)<=Date.now())throw new PlanError(409,'El partido comenzó o la selección cambió. Actualizá la libreta.');
 const selected=withNotebookReference(pick,input.data.line??pick.line,input.data.side??pick.side);
 return reply({...await store.save(user.userId,selected),result:{status:'scheduled',value:null}});
}catch(e){return fail(e);}}
