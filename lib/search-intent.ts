import type {PlayerBrowserOptions} from './player-browser';
import {teamNames} from './team-overview';
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
export type SearchIntent={patch:Partial<PlayerBrowserOptions>;chips:string[];unrecognized:string;destination?:{label:string;href:string}};
export function parseSearchIntent(raw:string):SearchIntent{
 let text=normalize(raw.slice(0,180));const patch:Partial<PlayerBrowserOptions>={},chips:string[]=[];
 const destinations=[[/^(mis )?apuestas$/,'Mis apuestas','/seguimiento?tab=apuestas'],[/^(mis )?(lecturas|la libreta|libreta)( guardadas)?$/,'La libreta','/libreta'],[/^(mis )?analisis guardados$/,'Análisis guardados','/seguimiento?tab=analisis'],[/^(partidos|jornada)( de)?( hoy)?$/,'Partidos','/jornada'],[/^(ayuda|soporte)$/,'Ayuda','/ayuda']] as const;
 for(const [pattern,label,href] of destinations)if(pattern.test(text))return {patch,chips,unrecognized:'',destination:{label,href}};
 const take=(regex:RegExp,apply:(m:RegExpExecArray)=>void|boolean)=>{const m=regex.exec(text);if(!m)return;if(apply(m)===false)return;text=text.replace(m[0],' ').replace(/\s+/g,' ').trim();};
 take(/\b(?:juegan?|partidos? de|para) hoy\b|\bhoy\b/,()=>{patch.today=true;chips.push('Juegan hoy · ARG');});
 take(/\b(?:mas de|al menos|minimo de|minimo|desde)\s+(\d{1,2}(?:[.,]\d)?)\s*(?:minutos|min)\b|\b(\d{1,2}(?:[.,]\d)?)\+\s*(?:minutos|min)\b/,m=>{const n=Number((m[1]??m[2]).replace(',','.'));if(n<=60){patch.minMinutes=n;patch.minMinutesExclusive=m[0].startsWith('mas de');chips.push('Min promedio '+(patch.minMinutesExclusive?'> ':'≥ ')+n);}else return false;});
 take(/\b(?:ultimos|ultimas|l)\s*(5|10|20|30)\b/,m=>{patch.last=Number(m[1]);chips.push('L'+m[1]);});
 take(/\btemporada(?: completa)?\b/,()=>{patch.last=0;chips.push('Temporada');});
 take(/\b(?:minimo(?: de)?|al menos) (\d{1,2}) partidos\b/,m=>{patch.minGames=Math.max(1,Math.min(82,Number(m[1])));chips.push(patch.minGames+'+ PJ');});
 const stats:[RegExp,PlayerBrowserOptions['market'],string][]=[[/\b(?:puntos|pts)\s*\+\s*(?:rebotes|reb)\s*\+\s*(?:asistencias|ast)\b/,'pra','PTS + REB + AST'],[/\b(?:triples intentados|3pa)\b/,'threeAttempts','Triples intentados'],[/\btiros intentados\b/,'fieldGoalsAttempted','Tiros intentados'],[/\brebotes\b/,'rebounds','Rebotes'],[/\basistencias\b/,'assists','Asistencias'],[/\btriples\b/,'threes','Triples'],[/\bpuntos\b/,'points','Puntos'],[/\brobos\b/,'steals','Robos'],[/\bbloqueos\b/,'blocks','Bloqueos']];
 for(const [pattern,market,label] of stats)if(pattern.test(text)){take(pattern,()=>{patch.market=market;chips.push(label);});break;}
 take(/\bmi seguimiento\b/,()=>{patch.following=true;chips.push('Mi seguimiento');});
 take(/\b(?:mayor|mejor) (?:cumplimiento|frecuencia)\b/,()=>{patch.sort='rate';chips.push('Orden: cumplimiento');});
 take(/\b(?:mayor|mejor) promedio\b/,()=>{patch.sort='average';chips.push('Orden: promedio');});
 for(const [code,name] of Object.entries(teamNames)){const aliases=[code,normalize(name),normalize(name).split(' ').at(-1)!].filter(v=>v.length>=3);const match=aliases.find(alias=>new RegExp('\\b'+alias+'\\b','i').test(text));if(match){take(new RegExp('\\b'+match+'\\b','i'),()=>{patch.team=code;chips.push(name);});break;}}
 text=text.replace(/\b(partidos|jugadores|jugador|buscar|busca|mostra|mostrar|con|de|del|en|y|que|tengan|promedio)\b/g,' ').replace(/[;,]/g,' ').replace(/\s+/g,' ').trim();
 if(text)patch.query=text.slice(0,80);
 return {patch,chips,unrecognized:text};
}
