'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Ellipsis,SlidersHorizontal,X,ChevronDown,RotateCcw} from 'lucide-react';
import {homeBlocks,readHomeLayout,type HomeBlockId,type HomeBlockMode} from '../../lib/home-experience';
import useHomeMemory from './use-home-memory';
import {useResearchIdentity} from './data';
import ui from './home-dashboard.module.css';
import css from './home-layout.module.css';

const modes={normal:'Completo',compact:'Reducido',less:'Me interesa menos',hidden:'Oculto'} as const;
export function useHomeLayout(){
 const [raw,store]=useHomeMemory('layout',1000),identity=useResearchIdentity(),[undo,setUndo]=useState<{scope:string|undefined;raw:string|null;message:string}|null>(null),layout=identity.name?readHomeLayout(raw):{};
 function update(id:HomeBlockId,mode:HomeBlockMode){setUndo({scope:identity.scope,raw,message:homeBlocks[id]+': '+modes[mode].toLowerCase()});const next={...layout};if(mode==='normal')delete next[id];else next[id]=mode;store(Object.keys(next).length?JSON.stringify(next):null);if(mode==='hidden')requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('[data-home-layout-open]')?.focus());}
 function reset(){setUndo({scope:identity.scope,raw,message:'Inicio restablecido'});store(null);}
 return {layout,update,reset,undo:undo?.scope===identity.scope?undo:null,dismiss:()=>setUndo(null),restore:()=>{if(undo&&undo.scope===identity.scope)store(undo.raw);setUndo(null);}};
}
type LayoutController=ReturnType<typeof useHomeLayout>;
export function HomeLayoutControls({controller,compareActive,onSetup}:{controller:LayoutController;compareActive:boolean;onSetup?:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),identity=useResearchIdentity();
 if(!identity.name)return null;
 const target=typeof document==='undefined'?null:document.querySelector('[data-product-workspace]');
 return <><button type="button" data-home-layout-open className={css.open} onClick={()=>dialog.current?.showModal()}><SlidersHorizontal size={16}/><span>Personalizar inicio</span></button><dialog ref={dialog} className={ui.homeDialog} aria-label="Personalizar inicio"><header><h2>Tu inicio</h2><button type="button" aria-label="Cerrar personalización" onClick={()=>dialog.current?.close()}><X size={20}/></button></header><div className={css.options}>{Object.entries(homeBlocks).map(([id,label])=><label key={id}><span>{label}</span><select aria-label={'Mostrar '+label} value={controller.layout[id as HomeBlockId]??'normal'} onChange={e=>controller.update(id as HomeBlockId,e.target.value as HomeBlockMode)}>{Object.entries(modes).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>)}<button className={css.reset} type="button" onClick={()=>{dialog.current?.close();onSetup?.();}}>Elegir jugadores y equipos</button><button className={css.reset} type="button" onClick={controller.reset}><RotateCcw size={15}/>Restablecer inicio</button></div><footer><button className={ui.primary} type="button" onClick={()=>dialog.current?.close()}>Listo</button></footer></dialog>{target&&controller.undo&&createPortal(<div className={css.toast} data-comparing={compareActive||undefined} role="status"><span>{controller.undo.message}</span><button type="button" onClick={controller.restore}>Deshacer</button><button type="button" aria-label="Cerrar aviso de personalización" onClick={controller.dismiss}><X size={16}/></button></div>,target)}</>;
}
export function HomeBlock({id,controller,children}:{id:HomeBlockId;controller:LayoutController;children:ReactNode}){
 const identity=useResearchIdentity(),[open,setOpen]=useState(false),mode=controller.layout[id]??'normal',menu=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const outside=(event:PointerEvent)=>{if(menu.current?.open&&event.target instanceof Node&&!menu.current.contains(event.target))menu.current.open=false;};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 if(mode==='hidden')return null;
 const expanded=mode==='normal'||open;
 return <div className={css.block} data-home-block={id} data-mode={mode}><div className={css.blockBar}>{mode!=='normal'&&<button className={css.expand} type="button" aria-expanded={expanded} onClick={()=>setOpen(!open)}>{homeBlocks[id]}<small>{mode==='less'?'Menor prioridad':'Vista reducida'}</small><ChevronDown size={15}/></button>}{identity.name&&<details ref={menu} name="home-block-options" data-home-block-options className={css.menu} onKeyDown={event=>{if(event.key==='Escape'&&menu.current){event.preventDefault();event.stopPropagation();menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}><summary aria-label={'Opciones de '+homeBlocks[id]}><Ellipsis size={18}/></summary><div>{Object.entries(modes).map(([value,label])=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>{controller.update(id,value as HomeBlockMode);setOpen(false);if(menu.current)menu.current.open=false;}}>{label}</button>)}</div></details>}</div>{expanded&&children}</div>;
}
