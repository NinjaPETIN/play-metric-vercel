import type {MatchForecast,ForecastMatch,ForecastResponse} from './match-forecast';
import type {Player} from './data';
import type {PlayerInjury} from './player-injuries';
export function forecastComparison(projected:number|null|undefined,actual:number|null|undefined,voided=false){
 const p=Number.isFinite(projected)?projected!:null,a=Number.isFinite(actual)?actual!:null;
 return {projected:p,actual:voided?null:a,difference:!voided&&p!==null&&a!==null?Math.round((a-p)*10)/10:null,state:voided?'void' as const:a===null?'pending' as const:p===null?'unestimated' as const:'complete' as const};
}
export type ForecastChange={id:string;kind:'availability'|'schedule'|'minutes'|'coverage';title:string;detail:string;urgent:boolean};
export function forecastChanges(f:MatchForecast,match:ForecastMatch,players:Player[],injuries:PlayerInjury[]|null,injuriesAt:string|null,now=Date.now(),previous:MatchForecast|null=null,fixtures:ForecastMatch[]=[]):ForecastChange[]{
 const changes:ForecastChange[]=[],prior=new Map(fixtures.filter(g=>g.id!==match.id&&g.status===3&&g.competition===match.competition&&g.date<match.date).map(g=>[g.id,g]));
 if(previous&&previous.match.id===match.id&&previous.match.startsAt!==match.startsAt)changes.push({id:'schedule',kind:'schedule',title:'Horario modificado',detail:'La lectura anterior corresponde a otro horario. Esta previa identifica el encuentro reprogramado.',urgent:true});
 if(/postpon|cancel|delay|suspend|demor|posterg/i.test(match.statusText))changes.push({id:'status',kind:'schedule',title:'Revisar estado del encuentro',detail:match.statusText.slice(0,120),urgent:true});
 if(!f.capturedAt||match.status!==1||Date.parse(match.startsAt??'')<=now)return changes;
 const fresh=injuries!==null&&Number.isFinite(Date.parse(injuriesAt??''))&&Date.parse(injuriesAt!)<=now+5000&&now-Date.parse(injuriesAt!)<3600000;
 if(!fresh&&f.injuriesAvailable)changes.push({id:'injuries',kind:'coverage',title:'Reporte actual sin comprobar',detail:'La lectura registrada conserva el reporte que tenía al generarse.',urgent:false});
 for(const p of f.players){
  const injury=fresh?injuries!.find(r=>r.playerId===p.id&&(!r.team||r.team===p.team)&&Date.parse(r.reportedAt)<=now):null;
  if(injury&&(injury.status!==p.availability?.status||injury.reason!==p.availability?.reason))changes.push({id:'injury:'+p.id,kind:'availability',title:p.name+' · '+injury.status,detail:injury.reason.slice(0,220),urgent:injury.status==='Fuera'||injury.status==='En duda'});
  const player=players.find(r=>r.id===p.id);if(!player)continue;
  const seen=new Set<string>(),history=player.games.filter(g=>{const game=g.gameId?prior.get(g.gameId):null;if(!game||seen.has(game.id)||g.date!==game.date||g.opponent!==(g.home?game.away:game.home)||g.team&&g.team!==(g.home?game.home:game.away))return false;seen.add(game.id);return g.played&&Number.isFinite(g.minutes)&&g.minutes>0&&g.minutes<=65&&g.date<match.date&&g.gameId!==match.id;}).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
  if(history.length<8)continue;
  const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length,minutes=Math.min(42,mean(history.slice(0,5).map(g=>g.minutes))*.6+mean(history.map(g=>g.minutes))*.4);
  if(Math.abs(minutes-p.minutes)>=3)changes.push({id:'minutes:'+p.id,kind:'minutes',title:p.name+' · Cambio de minutos',detail:p.minutes.toLocaleString('es-AR')+' previstos al registrar · '+(Math.round(minutes*10)/10).toLocaleString('es-AR')+' según el historial actual.',urgent:false});
 }
 return changes.slice(0,18);
}
export function forecastReadingSignature(data:ForecastResponse){
 const {generatedAt,sourceAt,...forecast}=data.forecast;void generatedAt;void sourceAt;
 return JSON.stringify({forecast,outcome:data.outcome,quality:data.quality,recording:data.recording,changes:data.changes??[],history:data.history});
}
