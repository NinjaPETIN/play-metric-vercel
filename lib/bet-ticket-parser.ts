import {betName,type BetMarket} from './bet-tickets';
export type TicketHint={playerId:string;playerName:string;market:BetMarket|null;side:'over'|'under'|null;line:number|null;unsupported:boolean;context?:string};
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function parseBetTicket(text:string,players:{id:string;name:string}[]):TicketHint[]{
 const lines=text.slice(0,16000).split(/\r?\n/).map(s=>s.trim()).filter(Boolean),out:TicketHint[]=[];
 for(let i=0;i<lines.length&&out.length<12;i++){
  const name=betName(lines[i]),matched=players.filter(p=>name.includes(betName(p.name)));if(matched.length!==1)continue;
  const p=matched[0],chunk=[lines[i]];
  for(let j=i+1;j<Math.min(lines.length,i+5);j++){if(players.some(p=>betName(lines[j]).includes(betName(p.name))))break;chunk.push(lines[j]);}
  const s=normalize(chunk.join(' ')),unsupported=/\b(cuarto|mitad|quarter|half|q[1-4]|[1-4]q|primer tiempo|first basket|primera canasta|doble doble|triple doble)\b/.test(s);
  const combination=chunk.map(line=>{const v=normalize(line),p=/\b(puntos|points|pts)\b/.test(v),r=/\b(rebotes|rebounds|reb|rebs)\b/.test(v),a=/\b(asistencias|assists|ast|asts)\b/.test(v);return p&&r&&a?'pra':r&&a?'ra':p&&a?'pa':p&&r?'pr':null;}).find(Boolean);
  const market:BetMarket|null=combination??(/puntos.*rebotes.*asistencias|points.*rebounds.*assists|\bpra\b/.test(s)?'pra':/rebotes.*asistencias|rebounds.*assists/.test(s)?'ra':/puntos.*asistencias|points.*assists/.test(s)?'pa':/puntos.*rebotes|points.*rebounds/.test(s)?'pr':/triples intentados|3.?point.*attempt|3pa/.test(s)?'threeAttempts':/tiros intentados|field goal.*attempt|fga/.test(s)?'fieldGoalsAttempted':/triples|3.?point|3pm/.test(s)?'threes':/rebotes|rebounds|\breb\b/.test(s)?'rebounds':/asistencias|assists|\bast\b/.test(s)?'assists':/robos|steals/.test(s)?'steals':/bloqueos|blocks/.test(s)?'blocks':/perdidas|turnovers/.test(s)?'turnovers':/puntos|points|\bpts\b/.test(s)?'points':null);
  const regular=/(mas de|menos de|over|under|superior a|inferior a)\s*[:(]?\s*(\d{1,3}(?:[.,]\d)?)(?![\d.,])/.exec(s)??/\b(O|U)\s*[:(]?\s*(\d{1,3}(?:[.,]\d)?)(?![\d.,])/.exec(chunk.join(' ')),plus=/(\d{1,3})\s*\+/.exec(s);
  const side=regular?(/menos|under|inferior|^U$/.test(regular[1])?'under':'over'):plus?'over':null,line=regular?Number(regular[2].replace(',','.')):plus?Number(plus[1])-.5:null;
  out.push({playerId:p.id,playerName:p.name,market:unsupported?null:market,side,line:line!==null&&line>=0&&line<=300&&Number.isInteger(line*2)?line:null,unsupported,context:[...lines.slice(Math.max(0,i-3),i),...chunk].join('\n')});
 }
 return out.filter((r,i)=>out.findIndex(x=>x.playerId===r.playerId&&x.market===r.market&&x.side===r.side&&x.line===r.line)===i);
}
