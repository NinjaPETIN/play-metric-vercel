import {accountJson} from '../../../../lib/account-security';
import {PlanError} from '../../../../lib/account-plan';
import {databaseClient} from '../../../../lib/database-env';
import {performanceReading} from '../../../../lib/experience-performance';
import {ExperiencePerformanceStore} from '../../../../lib/experience-performance-store';
import {consumeBudget,connectionHash} from '../../../../lib/metrics-budget';
export async function POST(request:Request){try{const row=performanceReading.safeParse(await accountJson(request,1800));if(!row.success)return Response.json({error:'Medición no válida.'},{status:400});const secret=process.env.COLLECTOR_SECRET;if(!secret)return new Response(null,{status:503});if(!await consumeBudget('performance-global',5000,86400000)||!await consumeBudget('performance-connection:'+connectionHash(request,secret),20,60000))return new Response(null,{status:429,headers:{'Retry-After':'60'}});const db=databaseClient();await new ExperiencePerformanceStore(db).record(row.data);await db.execute({sql:"delete from provider_cache where key in (select key from provider_cache where key like 'sl:perf%' and expires_at<? limit 100)",args:[new Date().toISOString()]});return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});}catch(e){return Response.json({error:'Medición no disponible.'},{status:e instanceof PlanError?e.status:503});}}
