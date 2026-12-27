import ui from './research-placeholder.module.css';
export default function ResearchPlaceholder({kind='tools',label='Cargando herramientas…'}:{kind?:'list'|'chart'|'tools';label?:string}){
 return <div className={ui.placeholder} data-kind={kind} role="status" aria-label={label}><span className="sr-only">{label}</span><div aria-hidden="true">{Array.from({length:kind==='list'?5:3},(_,i)=><i key={i}/>)}</div></div>;
}
