import {socialReadingMetrics} from '../../../../lib/social-reading-summary';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {PlanError} from '../../../../lib/account-plan';
import {accountRequestBudget} from '../../../../lib/account-request-budget';
import {readCommunity,CommunityError} from '../../../../lib/community-store';
import {notebookInputs} from '../../../../lib/notebook-feed';
import {settleNotebook} from '../../../../lib/notebook';
import {originalReadingTime} from '../../../../lib/reading-journal';
import {cachedNbaRead} from '../../../../lib/read-cache';
import {loadDashboard} from '../../../../lib/provider';
import type {SocialReading} from '../../../../lib/community-types';
export const maxDuration=60;
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function GET(request:Request){try{
 const user=await getChatGPTUser();if(!user)throw new PlanError(401,'Ingresá para consultar las lecturas de Comunidad.');await accountRequestBudget(user.userId,'references',120);
 const q=new URL(request.url).searchParams,id=Number(q.get('entryId'));if(q.size!==1||!Number.isSafeInteger(id)||id<1)throw new PlanError(400,'Publicación no válida.');
 const entry=(await readCommunity(user.userId,{view:'post',entryId:id})).entries?.[0];if(!entry?.reading)throw new PlanError(404,'La lectura ya no está disponible.');
 const profile=await readCommunity(user.userId,{view:'profile',handle:entry.author.handle,section:'analysis'}),readings=(profile.entries??[]).flatMap(e=>e.reading?[{entryId:e.id,reading:e.reading}]:[]),{data,calendar}=await notebookInputs();
 const seasons=new Map<number,typeof data|null>([[data.season,data]]);for(const season of [...new Set([entry.reading,...readings.map(r=>r.reading)].map(r=>r.pick.season))].slice(0,4))if(!seasons.has(season))seasons.set(season,await cachedNbaRead('libreta:history:'+season,()=>loadDashboard(season,'regular',true)).catch(()=>null));
 const result=(reading:SocialReading)=>{const source=seasons.get(reading.pick.season),match=source?.teamGames.find(g=>g.id===reading.pick.game.id&&g.home===reading.pick.game.home&&g.away===reading.pick.game.away&&g.date===reading.pick.game.date),settled=settleNotebook(reading.pick,source?.players??[],calendar.games,source?.teamGames??[]),verified=!!match&&!!source&&!(source as {dataStale?:boolean}).dataStale&&settled.value!==null&&['won','lost','push'].includes(settled.status),official=calendar.games.find(g=>g.id===reading.pick.game.id&&g.home===reading.pick.game.home&&g.away===reading.pick.game.away&&g.date===reading.pick.game.date),pre=!!official?.startsAt&&reading.publishedAt<Date.parse(official.startsAt)&&originalReadingTime(reading.pick,new Date(reading.publishedAt).toISOString());return {timing:!official?.startsAt?'unknown':pre?'before':'after',status:settled.status,value:verified?settled.value:null,verified,pre,difference:verified?settled.value!-reading.pick.projection:null};};
 const history=readings.map(r=>({entryId:r.entryId,player:r.reading.pick.player.name,market:r.reading.pick.market,line:r.reading.pick.line,projection:r.reading.pick.projection,publishedAt:r.reading.publishedAt,...result(r.reading)})),eligible=history.filter(r=>r.pre&&r.verified),mae=new Set(eligible.map(r=>r.market)).size===1?eligible.reduce((s,r)=>s+Math.abs(r.difference!),0)/eligible.length:null;
 return reply({reading:entry.reading,result:result(entry.reading),history,summary:{visible:history.length,verified:eligible.length,mae,metrics:socialReadingMetrics(history),scope:'Últimas 30 publicaciones visibles de análisis; se omiten publicaciones retiradas y bloqueadas. Solo las compartidas antes del horario original y del inicio confirmado entran en la comparación.'}});
}catch(e){return reply({error:e instanceof PlanError||e instanceof CommunityError?e.message:'No pudimos comprobar los resultados de esta lectura.'},e instanceof PlanError||e instanceof CommunityError?e.status:503);}}
