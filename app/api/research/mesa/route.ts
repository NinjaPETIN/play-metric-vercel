import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {PlanError,accountPlan,authorizePlayer} from '../../../../lib/account-plan';
import {databaseClient} from '../../../../lib/database-env';
import {ResearchStore} from '../../../../lib/research-store';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {teamNames} from '../../../../lib/team-overview';
import {researchMarkets,type ResearchSelection} from '../../../../lib/editorial-research';
import {loadPlayerDashboard} from '../../../../lib/provider';
import {cachedNbaRead} from '../../../../lib/read-cache';

const id=z.string().uuid(),playerId=z.string().regex(/^\d{1,10}$/);
const selection=z.object({players:z.array(playerId).min(1).max(6).refine(a=>new Set(a).size===a.length),market:z.enum(researchMarkets),last:z.union([z.literal(0),z.literal(5),z.literal(10),z.literal(20),z.literal(30)]),venue:z.enum(['all','home','away']),opponent:z.string().refine(v=>v==='all'||Object.hasOwn(teamNames,v)),minutes:z.number().min(0).max(60),line:z.number().min(0).max(200).nullable(),season:z.number().int().min(2000).max(2100).nullable(),side:z.enum(['over','under']).optional(),excluded:z.array(z.string().regex(/^\d{10}$|^20\d{2}-\d{2}-\d{2}$/)).max(200).optional(),sample:z.array(z.string().regex(/^\d{10}$|^20\d{2}-\d{2}-\d{2}$/)).max(200).optional(),from:z.string().date().optional(),to:z.string().date().optional(),competition:z.enum(['regular','preseason','playoffs']).optional(),contextGame:z.string().regex(/^(?:\d{10}|espn-\d{1,12})$/).optional(),contextRival:z.string().refine(v=>Object.hasOwn(teamNames,v)).optional()}).strict();
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),selection}).strict(),
 z.object({action:z.literal('join'),id}).strict(),
 z.object({action:z.literal('selection'),id,selection,revision:z.number().int().positive()}).strict(),
 z.object({action:z.literal('note'),id,player:playerId,game:z.string().regex(/^\d{10}$|^20\d{2}-\d{2}-\d{2}$/),date:z.string().date(),body:z.string().trim().min(2).max(500)}).strict(),
]);
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(e:unknown)=>reply({error:e instanceof PlanError?e.message:'No pudimos actualizar la mesa. Volvé a intentar.'},e instanceof PlanError?e.status:503);
async function actor(){const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para compartir mesas y anotaciones.');await accountRequestBudget(user.userId,'references');return user;}
export async function GET(request:Request){try{const user=await actor(),raw=new URL(request.url).searchParams.get('id'),store=new ResearchStore(databaseClient());if(raw===null)return reply({desks:await store.list(user.userId)});const key=id.safeParse(raw);if(!key.success)throw new PlanError(400,'Mesa no válida.');return reply(await store.get(key.data,user.userId));}catch(e){return fail(e);}}
export async function POST(request:Request){try{
 const user=await actor(),parsed=schema.safeParse(await accountJson(request));if(!parsed.success)throw new PlanError(400,'Revisá la selección y la anotación.');const input=parsed.data,store=new ResearchStore(databaseClient());
 if(input.action==='create'||input.action==='selection'){
  const account=await accountPlan();if(account.plan!=='pro')throw new PlanError(403,'Compartir mesas está incluido en Pro y Elite.');
  if(input.selection.players.length>(account.tier==='elite'?6:3))throw new PlanError(403,'Tu plan permite hasta '+(account.tier==='elite'?6:3)+' jugadores por mesa.');
  for(const player of input.selection.players)await authorizePlayer(player);
  if(input.action==='create')return reply(await store.create(user.userId,user.fullName?.slice(0,80)??'Analista',input.selection as ResearchSelection),201);
  return reply(await store.change(input.id,user.userId,{kind:'selection',selection:input.selection as ResearchSelection,revision:input.revision}));
 }
 if(input.action==='join')return reply(await store.change(input.id,user.userId,{kind:'join',name:user.fullName?.slice(0,80)??'Analista'}));
 const desk=await store.get(input.id,user.userId);if(!desk.joined)throw new PlanError(403,'Sumate a la mesa para anotar.');
 if(!desk.selection.players.includes(input.player))throw new PlanError(400,'Jugador ajeno a la mesa.');
 await authorizePlayer(input.player);
 const data=await cachedNbaRead('desk-note:'+input.player+':'+(desk.selection.season??'latest')+':'+(desk.selection.competition??'regular'),()=>loadPlayerDashboard(input.player,desk.selection.season??undefined,desk.selection.competition??'regular'));
 if(!data.players.some(p=>p.id===input.player&&p.games.some(g=>(g.gameId??g.date)===input.game&&g.date===input.date)))throw new PlanError(400,'El partido no pertenece a este jugador.');
 return reply(await store.change(input.id,user.userId,{kind:'note',note:{player:input.player,game:input.game,date:input.date,body:input.body}}));
}catch(e){return fail(e);}}
