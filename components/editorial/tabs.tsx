'use client';
import {useId} from 'react';
import styles from './editorial.module.css';
export default function ResearchTabs<T extends string>({label,items,value,onChange,controls,className=''}:{className?:string;label:string;items:{value:T;label:string}[];value:T;onChange:(value:T)=>void;controls:string}){
 const prefix=useId();
 return <div className={styles.evidenceTabs+' '+className} role="tablist" aria-label={label}>{items.map((item,index)=><button key={item.value} id={prefix+':'+item.value} role="tab" aria-selected={value===item.value} aria-controls={controls} tabIndex={value===item.value?0:-1} onClick={()=>onChange(item.value)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;onChange(items[next].value);event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();}}>{item.label}</button>)}</div>;
}
