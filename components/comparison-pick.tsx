'use client';
import {Check,Columns2} from 'lucide-react';
export default function ComparisonPick({name,selected,disabled,onToggle}:{name:string;selected:boolean;disabled:boolean;onToggle:()=>void}){
 return <button type="button" className="comparison-pick" aria-label={'Comparar '+name} aria-pressed={selected} disabled={disabled} onClick={onToggle}>{selected?<Check size={16} aria-hidden="true"/>:<Columns2 size={16} aria-hidden="true"/>}<span>{selected?'Agregado':'Comparar'}</span></button>;
}
