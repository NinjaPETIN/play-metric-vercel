import {z} from 'zod';
import type {Market} from './analytics';
import type {BoxFeed} from './live-boxscore';
export const betMarkets=['points','rebounds','assists','threes','pa','pr','ra','pra','steals','blocks','turnovers','fieldGoalsAttempted','threeAttempts'] as const satisfies readonly Market[];
export type BetMarket=typeof betMarkets[number];
const legInput=z.object({gameId:z.string().regex(/^\d{10}$/),playerId:z.string().regex(/^\d{1,10}$/),market:z.enum(betMarkets),side:z.enum(['over','under']),line:z.number().finite().min(0).max(300).refine(n=>Number.isInteger(n*2))}).strict().refine(l=>l.side!=='under'||l.line>0);
export const betAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('save'),id:z.uuid(),revision:z.number().int().min(0).max(10000),title:z.string().trim().max(70),legs:z.array(legInput).min(1).max(12)}).strict(),
 z.object({action:z.literal('remove'),id:z.uuid(),revision:z.number().int().min(1).max(10000)}).strict(),
 z.object({action:z.literal('settle'),id:z.uuid(),revision:z.number().int().min(1).max(10000),leg:z.number().int().min(0).max(11),result:z.enum(['won','lost','void','push','automatic'])}).strict(),
]);
export type BetLegInput=z.infer<typeof legInput>;
export type BetResult='won'|'lost'|'void'|'push';
export type BetLeg=BetLegInput&{playerName:string;team:string;game:{id:string;season:number;date:string;startsAt:string|null;home:string;away:string;competition:'regular'|'preseason'|'playoffs'};manual?:BetResult|null};
export type BetTicket={id:string;revision:number;title:string;legs:BetLeg[];savedAt:string;updatedAt:string};
export type BetSupport={minutes:number|null;attempts:number|null;fouls:number|null};
export type BetLegProgress={context?:BetSupport;state:'scheduled'|'live'|'reached'|'exceeded'|'won'|'lost'|'push'|'review'|'void';value:number|null;target:number;remaining:number|null;percent:number|null;stale:boolean;at:string|null;manual:boolean;detail:string;score:string|null};
export type BetTicketView=BetTicket&{progress:BetLegProgress[]};
export type BetFeed={tickets:BetTicketView[];checkedAt:string};
export type BetOptions={season:number;players:{id:string;name:string;team:string;teams:string[]}[];games:BetLeg['game'][]};
export const betName=(name:string)=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function betProgress(leg:BetLeg,reading:{value:number|null;state:'scheduled'|'live'|'final'|'review';at:string|null;stale?:boolean;dnp?:boolean;detail?:string;score?:string|null}):BetLegProgress{
 const target=leg.side==='over'?Math.floor(leg.line)+1:Math.ceil(leg.line)-1,value=Number.isFinite(reading.value)?reading.value:null,stale=!!reading.stale;
 const remaining=value===null?null:leg.side==='over'?Math.max(0,target-value):Math.max(0,target-value);
 const percent=value===null?null:leg.side==='over'?Math.min(100,value/Math.max(1,target)*100):null;
 let state:BetLegProgress['state']=reading.state==='final'?'review':reading.state;
 if(reading.state==='final'&&!reading.dnp&&value!==null)state=value===leg.line?'push':(leg.side==='over'?value>leg.line:value<leg.line)?'won':'lost';
 if(reading.state==='live'&&!stale&&value!==null){if(leg.side==='over'&&value>leg.line)state='reached';if(leg.side==='under'&&value>=leg.line)state='exceeded';}
 if(leg.manual)state=leg.manual;
 return {state,value,target,remaining,percent,stale,at:reading.at,manual:!!leg.manual,detail:reading.dnp?'Sin participación · Revisá las reglas de tu casa':reading.detail??'',score:reading.score??null};
}
const add=(...ns:(number|null|undefined)[])=>ns.some(n=>n==null)?null:ns.reduce<number>((a,b)=>a+b!,0);
export function betBoxProgress(leg:BetLeg,feed:BoxFeed|null,now=Date.now()):BetLegProgress|null{
 const box=feed?.data,g=box?.game;if(!g||g.nbaId!==leg.gameId||g.home!==leg.game.home||g.away!==leg.game.away||!leg.game.startsAt||g.startsAt!==leg.game.startsAt)return null;
 const matches=box!.teams.find(t=>t.code===leg.team)?.players.filter(p=>betName(p.name)===betName(leg.playerName))??[];if(matches.length!==1)return null;
 const p=matches[0],pair=(v:string|null,n:number)=>{const a=/^(\d+)-(\d+)$/.exec(v??'');return a?Number(a[n+1]):null;};
 const stats:Record<BetMarket,number|null>={points:p.points,rebounds:p.rebounds,assists:p.assists,threes:pair(p.threes,0),pa:add(p.points,p.assists),pr:add(p.points,p.rebounds),ra:add(p.rebounds,p.assists),pra:add(p.points,p.rebounds,p.assists),steals:p.steals,blocks:p.blocks,turnovers:p.turnovers,fieldGoalsAttempted:pair(p.fieldGoals,1),threeAttempts:pair(p.threes,1)};
 const age=now-Date.parse(feed!.fetchedAt??''),final=g.state==='final',stale=!final&&(feed!.status!=='ready'||!Number.isFinite(age)||age< -5000||age>90000);
 const progress=betProgress(leg,{value:p.didNotPlay?null:stats[leg.market],dnp:final&&p.didNotPlay,state:final?'final':g.state==='live'?'live':'review',stale,at:feed!.fetchedAt,detail:g.detail,score:g.away+' '+(g.awayScore??'—')+' – '+(g.homeScore??'—')+' '+g.home});
 const m=/^(\d{1,2})(?::([0-5]\d))?$/.exec(p.minutes??'');if(!p.didNotPlay)progress.context={minutes:m?Number(m[1])+Number(m[2]??0)/60:null,attempts:pair(p.fieldGoals,1),fouls:p.fouls};return progress;
}
export function betTicketStatus(progress:BetLegProgress[]){
 if(progress.some(p=>p.state==='lost'))return 'lost' as const;
 if(progress.every(p=>['won','void','push'].includes(p.state)))return progress.some(p=>p.state==='won')?'won' as const:'void' as const;
 return 'active' as const;
}
export function betProgressLabel(p:BetLegProgress,side:'over'|'under'){
 if(p.manual)return ({won:'Ganada',lost:'Perdida',void:'Anulada',push:'Reembolso'} as Record<string,string>)[p.state]+' · Manual';
 if(p.state==='scheduled')return 'Todavía no comenzó';
 if(p.stale)return 'Sin actualizar';
 if(p.state==='won')return 'Línea cumplida';if(p.state==='lost')return 'Línea no cumplida';if(p.state==='push')return 'Iguala la línea';if(p.state==='review')return 'Por revisar';
 if(p.state==='reached')return 'Línea alcanzada';if(p.state==='exceeded')return 'Sin margen';
 if(p.value===null)return 'Planilla pendiente';
 return side==='over'?'Faltan '+p.remaining:'Margen '+p.remaining;
}
