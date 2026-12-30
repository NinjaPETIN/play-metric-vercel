import type {NotebookPick} from '../../lib/notebook';
import {notebookShooting} from '../../lib/notebook-shooting';
import {fmt} from './data';
import ui from './notebook.module.css';
export default function NotebookShooting({pick}:{pick:NotebookPick}){
 const shooting=notebookShooting(pick.recent);
 return <section className={ui.shooting} aria-label="Volumen de tiro"><header><h3>Volumen de tiro</h3><small>Por partido · Misma muestra</small></header><dl>{([['fieldGoals','Tiros de campo intentados'],['threes','Triples intentados']] as const).map(([key,label])=>{const stat=shooting[key];return <div key={key}><dt>{label}</dt><dd>{fmt(stat.average)}<small>{stat.n?`${stat.n}/${stat.total} partidos con datos`:'Dato no disponible'}</small></dd></div>;})}</dl><p>Los tiros de campo incluyen dobles y triples; no incluyen tiros libres.</p></section>;
}
