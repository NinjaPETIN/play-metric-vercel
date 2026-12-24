import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {accountJson} from '../../../../lib/account-security';
import {accountPlan,authorizePlayer,PlanError} from '../../../../lib/account-plan';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {databaseClient,database} from '../../../../lib/database-env';
import {snapshotKey} from '../../../../lib/competitions';
import type {TeamGame} from '../../../../lib/nba-snapshot';
import {cachedNbaRead} from '../../../../lib/read-cache';
import {loadPlayerDashboard} from '../../../../lib/provider';
import {samplePlayer} from '../../../../lib/public-access';
import {blindCases,blindPrior,blindOutcome} from '../../../../lib/editorial-research';
import {ResearchStore,researchVersion} from '../../../../lib/research-store';
import {ApiError} from '../../../../lib/internal-api';

const querySchema=z.object({player:z.string().regex(/^\d{1,10}$/).default('2544'),game:z.string().regex(/^\d{10}$/).optional(),season:z.coerce.number().int().min(2000).max(2100).optional()}).strict();
const bodySchema=z.object({player:z.string().regex(/^\d{1,10}$/),game:z.string().regex(/^\d{10}$/),season:z.number().int().min(2000).max(2100),version:z.string().regex(/^[a-f0-9]{64}$/),note:z.string().trim().min(12).max(1500),question:z.string().trim().max(160)}).strict();
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(error:unknown)=>reply({error:error instanceof PlanError||error instanceof ApiError?error.message:'No pudimos abrir este caso. Volvé a intentar.'},error instanceof PlanError||error instanceof ApiError?error.status:503);
async function source(player:string,season?:number){
 const user=await getChatGPTUser();
 if(!user&&!samplePlayer(player))throw new PlanError(401,'Ingresá para abrir casos de este jugador.');
 if(user){await accountRequestBudget(user.userId,'references');if(!samplePlayer(player))await authorizePlayer(player);else await accountPlan();}
 const data=await cachedNbaRead('research-blind:'+player+':'+(season??'latest'),()=>loadPlayerDashboard(player,season,'regular'));
 const found=data.players.find(p=>p.id===player);if(!found)throw new PlanError(404,'Jugador no disponible.');
 const meta=await database.prepare('select payload from provider_cache where key=?').bind(snapshotKey(data.season,'regular')).first<{payload:string}>();
 let results=data.teamGames;try{const stored=JSON.parse(meta?.payload??'null') as {teamGames?:TeamGame[]}|null;if(Array.isArray(stored?.teamGames))results=stored.teamGames;}catch{}
 return {user,data:{...data,teamGames:results},player:found};
}
export async function GET(request:Request){try{
 const raw=Object.fromEntries(new URL(request.url).searchParams),parsed=querySchema.safeParse(raw);if(!parsed.success)throw new PlanError(400,'Caso no válido.');
 const {user,data,player}=await source(parsed.data.player,parsed.data.season),cases=blindCases(player,data.teamGames),chosen=parsed.data.game?cases.find(c=>c.id===parsed.data.game):cases[0];
 if(!chosen)return reply({cases:[],case:null,season:data.season,player:{id:player.id,name:player.name}});
 const games=blindPrior(player,chosen.date),version=researchVersion({id:chosen.id,player:player.id,games}),reading=user?await new ResearchStore(databaseClient()).reading(user.userId,player.id,chosen.id):null;
 // No current roster, injuries, season averages, future games or hidden outcome enter this response.
 return reply({cases,case:chosen,version:reading?.version??version,season:data.season,player:{id:player.id,name:player.name},games:reading?.sample??games,reading});
}catch(error){return fail(error);}}
export async function POST(request:Request){try{
 const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para guardar tu lectura y revelar el partido.');
 const parsed=bodySchema.safeParse(await accountJson(request));if(!parsed.success)throw new PlanError(400,'Escribí una lectura de entre 12 y 1500 caracteres.');
 const input=parsed.data,{data,player}=await source(input.player,input.season),chosen=blindCases(player,data.teamGames).find(c=>c.id===input.game);if(!chosen)throw new PlanError(404,'Caso no disponible.');
 const version=researchVersion({id:chosen.id,player:player.id,games:blindPrior(player,chosen.date)});if(version!==input.version)throw new PlanError(409,'La muestra se actualizó. Recargá el caso antes de revelar.');
 const game=player.games.find(g=>g.gameId===chosen.id)!,result=data.teamGames.find(g=>g.id===chosen.id)!;
 return reply({reading:await new ResearchStore(databaseClient()).reveal(user.userId,player.id,chosen.id,{note:input.note,question:input.question,version,sample:blindPrior(player,chosen.date),at:new Date().toISOString(),outcome:blindOutcome(game,result)})});
}catch(error){return fail(error);}}
