'use client';
import {useLayoutEffect,useState,type RefObject} from 'react';

/** The tooltip stays in the chart's reserved headroom and never escapes the panel. */
export function useHistoryChartTooltip(root:RefObject<HTMLDivElement|null>,plot:RefObject<HTMLDivElement|null>,ref:RefObject<HTMLDivElement|null>,active:string|null,enabled:boolean){
 const [position,setPosition]=useState<{left:number;top:number}|null>(null);
 useLayoutEffect(()=>{
  const element=root.current,tooltip=ref.current;
  if(!enabled||!active||!element||!tooltip)return;
  const measure=()=>{
   if(innerWidth<=760||!matchMedia('(hover:hover) and (pointer:fine)').matches){setPosition(null);return;}
   const bar=plot.current?.querySelector<HTMLElement>('.ux-chart-bar[data-active=true] .ux-chart-column'),caption=element.querySelector('.ux-chart-caption');
   if(!bar||!caption)return;
   const bounds=element.getBoundingClientRect(),column=bar.getBoundingClientRect(),label=tooltip.getBoundingClientRect();
   if(!bounds.width||!label.width)return;
   const left=Math.max(4,Math.min(bounds.width-label.width-4,column.left+column.width/2-bounds.left-label.width/2));
   const minimum=Math.max(caption.getBoundingClientRect().bottom-bounds.top+8,8-bounds.top),maximum=innerHeight-bounds.top-label.height-12;
   if(maximum<minimum){setPosition(null);return;}
   const top=Math.min(maximum,Math.max(minimum,column.top-bounds.top-label.height-16));
   setPosition(old=>old?.left===left&&old.top===top?old:{left,top});
  };
  measure();const resize=new ResizeObserver(measure);resize.observe(element);resize.observe(tooltip);
  window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
  return()=>{resize.disconnect();window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);};
 },[root,plot,ref,active,enabled]);
 return active&&enabled?position:null;
}
