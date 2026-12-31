import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {PlanError} from '../../../../lib/account-plan';
import {databaseClient} from '../../../../lib/database-env';
import {NotebookStore} from '../../../../lib/notebook-store';
import {ReadingJournalStore} from '../../../../lib/reading-journal-store';
import {readingKey,readingRuleAction,reviewReading} from '../../../../lib/reading-journal';
import {readingObservation} from '../../../../lib/reading-observation';
import {notebookInputs} from '../../../../lib/notebook-feed';
import {readRecentNbaBoxscore} from '../../../../lib/live-boxscore-store';
import {cachedNbaRead} from '../../../../lib/read-cache';
import {loadCalendar} from '../../../../lib/provider';
import {loadDashboard} from '../../../../lib/provider';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(e:unknown)=>reply({error:e instanceof PlanError?e.message:'No pudimos comprobar esta lectura. Se conserva el historial.'},e instanceof PlanError?e.status:503);
async function actor(){const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para consultar tus lecturas.');await accountRequestBudget(user.userId,'references',120);return user;}
export async function GET(request:Request){try{
 const user=await actor(),q=new URL(request.url).searchParams,key=readingKey.safeParse(q.get('key'));if(!key.success||q.size!==1)throw new PlanError(400,'Lectura no válida.');
 const row=(await new NotebookStore(databaseClient()).list(user.userId)).find(r=>r.key===key.data);if(!row)throw new PlanError(404,'Esta lectura ya no está en tu libreta.');
 const {data,calendar,injuries,quality}=await notebookInputs(),source=row.pick.season===data.season?data:await cachedNbaRead('libreta:history:'+row.pick.season,()=>loadDashboard(row.pick.season,'regular',true)),fixture=calendar.games.find(g=>g.id===row.pick.game.id),box=fixture&&[2,3].includes(fixture.status)?await readRecentNbaBoxscore(row.pick.game.id,calendar).catch(()=>null):null,event=readingObservation(row.pick,source,calendar,injuries,quality.status==='ready',box),journal=await new ReadingJournalStore(databaseClient()).observe(user.userId,row.key,event);
 return reply({key:row.key,pick:row.pick,savedAt:row.savedAt,journal,review:reviewReading(row.pick,journal.rules,event)});
}catch(e){return fail(e);}}
export async function POST(request:Request){try{
 const user=await actor(),parsed=readingRuleAction.safeParse(await accountJson(request,4000));if(!parsed.success)throw new PlanError(400,'Revisá las condiciones.');const a=parsed.data,row=(await new NotebookStore(databaseClient()).list(user.userId)).find(r=>r.key===a.key);if(!row)throw new PlanError(404,'Lectura no encontrada.');
 const calendar=await cachedNbaRead('calendar',loadCalendar),fixture=calendar?.games.find(g=>g.id===row.pick.game.id&&g.home===row.pick.game.home&&g.away===row.pick.game.away);if(!fixture?.startsAt||fixture.status!==1||Date.parse(fixture.startsAt)<=Date.now())throw new PlanError(409,'No se pueden cambiar condiciones de un encuentro iniciado o sin horario confirmado.');
 const journal=await new ReadingJournalStore(databaseClient()).conditions(user.userId,a.key,a.rules,a.revision,row.pick.game.startsAt);return reply({journal});
}catch(e){return fail(e);}}
