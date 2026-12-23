import {type Game} from '../lib/analytics';
import {teamNames} from '../lib/team-overview';
const number=(n:number)=>n.toLocaleString('es-AR',{maximumFractionDigits:1});
export default function CatalogGameTooltip({id,game,label,stat,line,side,reduced,loading,error,result,onClose,docked=false}:{id:string;game?:Game;label:string;stat:number|null;line:number|null;side:string;reduced:boolean;loading:boolean;error:string;result:string|null;onClose?:()=>void;docked?:boolean}){
 const outcome=stat===null?'Sin dato publicado':line===null||reduced?'':stat===line?'Empate':(side==='under'?stat<line:stat>line)?'Cumple la línea':'No cumple la línea';
 return <div id={id} role={onClose?'group':'tooltip'} aria-label={onClose?'Detalle del partido':undefined} className={'catalog-game-tooltip'+(onClose?' is-compact-detail':'')+(docked?' is-docked-detail':'')}>
  {onClose&&<button type="button" className="catalog-detail-close" aria-label="Cerrar detalle del partido" onClick={onClose}>×</button>}
  <strong>{stat===null?'—':number(stat)} {label.toLowerCase()}{outcome&&<span> · {outcome}</span>}</strong>
  {game?<><time dateTime={game.date}>{new Date(game.date+'T12:00:00Z').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time><b>{game.team?(teamNames[game.team]??game.team)+' vs. ': 'vs. '}{teamNames[game.opponent]??game.opponent}</b><span>{game.home?'Local':'Visitante'} · {number(game.minutes)} min</span>{result&&<span>Resultado: {result}</span>}</>:<span>{loading?'Cargando partido y fecha…':error||'No pudimos identificar el partido de esta muestra. Actualizá los resultados.'}</span>}
  {!onClose&&!reduced&&line!==null&&<small>Línea: {side==='under'?'menos de':'más de'} {number(line)} · {label.toLowerCase()}</small>}
 </div>;
}
