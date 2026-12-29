'use client';
import {useRef} from 'react';
import {Ellipsis,Pin,X} from 'lucide-react';
import {FollowButton} from '../watchlist-provider';
import ui from './home-dashboard.module.css';
export default function HomeCardActions({id,name,pinned,full,onPin}:{id:string;name:string;pinned:boolean;full:boolean;onPin:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 return <><button className={ui.compareButton} type="button" aria-label={'Más acciones de '+name} title="Más acciones" onClick={()=>dialog.current?.showModal()}><Ellipsis size={18}/></button><dialog ref={dialog} className={ui.homeDialog+' '+ui.cardActionDialog} aria-label={'Acciones de '+name}><header><h2>{name}</h2><button type="button" aria-label="Cerrar acciones del jugador" onClick={()=>dialog.current?.close()}><X size={20}/></button></header><div className={ui.cardActionList}><button type="button" aria-label={(pinned?'Desfijar a ':'Fijar a ')+name} disabled={full&&!pinned} onClick={()=>{onPin();dialog.current?.close();}}><Pin size={17}/>{pinned?'Quitar del inicio':'Fijar en inicio'}</button><FollowButton item={'nba:'+id} name={name} showLabel/></div><footer><button className={ui.primary} type="button" onClick={()=>dialog.current?.close()}>Listo</button></footer></dialog></>;
}
