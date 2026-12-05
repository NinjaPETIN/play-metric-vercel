'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
type Undo={scope:string;label:string;until:number;run:()=>void|Promise<void>};
export function useUndoAction(scope:string){
 const [action,setAction]=useState<Undo|null>(null),[busy,setBusy]=useState(false),active=useRef<Undo|null>(null);
 useEffect(()=>{if(!action)return;const timer=setTimeout(()=>{if(active.current===action)active.current=null;setAction(current=>current===action?null:current);},Math.max(0,action.until-Date.now()));return()=>clearTimeout(timer);},[action]);
 function offer(label:string,run:Undo['run']){const next={scope,label,until:Date.now()+20000,run};active.current=next;setAction(next);}
 async function undo(){const current=active.current;if(!current||current.scope!==scope||Date.now()>current.until){setAction(null);return;}active.current=null;setBusy(true);setAction(null);try{await current.run();}finally{setBusy(false);}}
 const notice:ReactNode=action?.scope===scope?<div className="undo-notice" role="status"><span>{action.label}</span><button type="button" className="button subtle" disabled={busy} onClick={()=>void undo()}>Deshacer</button><button type="button" className="icon" aria-label="Cerrar aviso" onClick={()=>{active.current=null;setAction(null);}}>×</button></div>:null;
 return {offer,notice};
}
