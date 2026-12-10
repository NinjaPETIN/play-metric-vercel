'use client';
import {useState,useSyncExternalStore,type ReactNode} from 'react';
const subscribe=(notify:()=>void)=>{const media=matchMedia('(min-width:1081px)');media.addEventListener('change',notify);return()=>media.removeEventListener('change',notify);};
const desktopSnapshot=()=>matchMedia('(min-width:1081px)').matches;
export default function CatalogContextPanel({children}:{children:ReactNode}){
 const desktop=useSyncExternalStore(subscribe,desktopSnapshot,()=>false),[expanded,setExpanded]=useState(false);
 return <details className="catalog-context-panel" open={desktop||expanded} onToggle={event=>{if(!desktop)setExpanded(event.currentTarget.open);}}><summary>Destacados y cambios <span aria-hidden="true">+</span></summary><div className="catalog-context-body">{children}</div></details>;
}
