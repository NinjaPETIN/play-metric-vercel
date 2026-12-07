import {z} from 'zod';
import {eliteActor} from '../../../../../lib/elite-access';
import {accountJson} from '../../../../../lib/account-security';
import {consumeBudget} from '../../../../../lib/metrics-budget';
import {loadPlayerDashboard} from '../../../../../lib/provider';
const schema=z.object({ids:z.array(z.string().regex(/^\d{1,10}$/)).min(2).max(6).refine(ids=>new Set(ids).size===ids.length),season:z.number().int().min(2000).max(2099),competition:z.enum(['regular','preseason','playoffs'])}).strict();
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export const maxDuration=30;
export async function POST(request:Request){try{const actor=await eliteActor(),body=schema.parse(await accountJson(request,2048));if(!await consumeBudget('elite-compare:'+actor.user.userId,30,60000))return reply({error:'Esperá un momento antes de comparar otra selección.'},429);const data=await Promise.all(body.ids.map(id=>loadPlayerDashboard(id,body.season,body.competition)));return reply({players:data.flatMap((source,i)=>source.players.filter(p=>p.id===body.ids[i]))});}catch(error){return reply({error:error instanceof z.ZodError?'Elegí entre dos y seis jugadores distintos.':(error as {status?:number}).status?(error as Error).message:'No pudimos cargar la comparación.'},(error as {status?:number}).status??(error instanceof z.ZodError?400:503));}}
