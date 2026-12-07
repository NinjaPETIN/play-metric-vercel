import {accountPlan} from '../../../../lib/account-plan';
import {accountTier,tierLimits} from '../../../../lib/plan-catalog';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {readAnalysisTabs} from '../../../../lib/analysis-tabs';
import {readCloudTabs,saveCloudTab,closeCloudTab} from '../../../../lib/analysis-tab-store';
import {consumeBudget} from '../../../../lib/metrics-budget';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function GET(){const user=await getChatGPTUser();if(!user)return reply({error:'Ingresá para sincronizar.'},401);try{const limits=tierLimits(accountTier(await accountPlan()));return reply({tabs:await readCloudTabs(user.userId,Date.now(),limits),limits});}catch{return reply({error:'No pudimos sincronizar.'},503);}}
export async function POST(request:Request){const user=await getChatGPTUser();if(!user)return reply({error:'Ingresá para sincronizar.'},401);try{
 const body=await accountJson(request,16000),limits=tierLimits(accountTier(await accountPlan()));if(!await consumeBudget('analysis-tabs:'+user.userId,60,60000))return reply({error:'Esperá un momento.'},429);
 if(body.operation==='close'&&Object.keys(body).length===2&&typeof body.id==='string'&&/^\d{1,10}$/.test(body.id))return reply({tabs:await closeCloudTab(user.userId,body.id,limits)});
 if(body.operation==='upsert'&&Object.keys(body).length===2){const tab=readAnalysisTabs(JSON.stringify([body.tab]),Date.now(),limits)[0];if(tab)return reply({tabs:await saveCloudTab(user.userId,tab,Date.now(),limits)});}
 return reply({error:'Análisis no válido.'},400);
 }catch(error){const status=(error as {status?:number}).status;return reply({error:'No pudimos guardar el análisis.'},status??503);}}
