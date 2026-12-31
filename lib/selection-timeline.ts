export type SelectionVersion={path:string;at:number;label:string};
export type SelectionTimeline={entries:SelectionVersion[];index:number};
export function appendSelection(history:SelectionTimeline|null,before:string,after:string,label:string,now=Date.now()):SelectionTimeline{
 const current=history?.entries[history.index]?.path===before?history:{entries:[{path:before,at:now,label:'Estado anterior'}],index:0};if(before===after)return current;
 const tail=current.entries[current.index],coalesce=label==='Búsqueda'&&tail.label===label&&now-tail.at<900&&current.index>0;
 const entries=[...current.entries.slice(0,current.index+(coalesce?0:1)),{path:after,at:now,label:label.slice(0,80)}].slice(-25);return {entries,index:entries.length-1};
}
export function readSelectionTimeline(raw:string|null,canonical:(path:string)=>string|null,now=Date.now()):SelectionTimeline|null{
 try{const h=JSON.parse(raw??'null');if(!h||!Array.isArray(h.entries)||h.entries.length>25||!Number.isInteger(h.index)||h.index<0||h.index>=h.entries.length)return null;const entries=h.entries.map((e:SelectionVersion)=>{if(typeof e.path!=='string'||e.path.length>10000||canonical(e.path)!==e.path||typeof e.at!=='number'||!Number.isFinite(e.at)||e.at>now+5000||now-e.at>86400000||typeof e.label!=='string'||e.label.length>80)throw Error();return e;});return {entries,index:h.index};}catch{return null;}
}
