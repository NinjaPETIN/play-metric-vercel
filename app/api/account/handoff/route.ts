import {z} from 'zod';
import QRCode from 'qrcode';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {PlanError} from '../../../../lib/account-plan';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {databaseClient} from '../../../../lib/database-env';
import {AnalysisHandoffStore} from '../../../../lib/analysis-handoff';
import {siteOrigin} from '../../../../lib/site-metadata';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','Referrer-Policy':'no-referrer'}});
const fail=(e:unknown)=>reply({error:e instanceof PlanError?e.message:'No pudimos preparar la continuidad del análisis.'},e instanceof PlanError?e.status:503);
async function actor(){const u=await getChatGPTUser();if(!u)throw new PlanError(401,'Ingresá con la misma cuenta para continuar.');await accountRequestBudget(u.userId,'references',60);return u;}
export async function GET(request:Request){try{const u=await actor();return reply(await new AnalysisHandoffStore(databaseClient()).get(u.userId,new URL(request.url).searchParams.get('token')));}catch(e){return fail(e);}}
export async function POST(request:Request){try{const u=await actor(),body=z.discriminatedUnion('action',[z.object({action:z.literal('create'),path:z.string().max(6000)}).strict(),z.object({action:z.literal('revoke'),token:z.string().uuid()}).strict()]).safeParse(await accountJson(request,7000));if(!body.success)throw new PlanError(400,'Revisá el análisis.');const store=new AnalysisHandoffStore(databaseClient());if(body.data.action==='revoke'){await store.revoke(u.userId,body.data.token);return reply({ok:true});}const row=await store.create(u.userId,body.data.path),url=siteOrigin()+'/continuar?token='+row.token,svg=await QRCode.toString(url,{type:'svg',margin:2,errorCorrectionLevel:'M',color:{dark:'#14212aff',light:'#ffffffff'}});return reply({...row,url,qr:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')},201);}catch(e){return fail(e);}}
