export const homeBlocks={schedule:'Jornada NBA',favorites:'Tu seguimiento',trends:'Tendencias',news:'Noticias y contexto'} as const;
export type HomeBlock=keyof typeof homeBlocks;
export type Presentation={density:'comfortable'|'compact';text:'normal'|'large';palette:'standard'|'accessible';order:HomeBlock[];hidden:HomeBlock[]};
export const defaultPresentation:Presentation={density:'comfortable',text:'normal',palette:'standard',order:['schedule','favorites','trends','news'],hidden:[]};
export function readPresentation(raw:string|null):Presentation{
 try{const p=JSON.parse(raw??'null');if(!p||typeof p!=='object')return {...defaultPresentation};const valid=(value:unknown):value is HomeBlock=>typeof value==='string'&&Object.hasOwn(homeBlocks,value);const order=[...new Set<HomeBlock>([...(Array.isArray(p.order)?p.order.filter(valid):[]),...defaultPresentation.order])];return {density:p.density==='compact'?'compact':'comfortable',text:p.text==='large'?'large':'normal',palette:p.palette==='accessible'?'accessible':'standard',order,hidden:Array.isArray(p.hidden)?[...new Set<HomeBlock>(p.hidden.filter(valid))]:[]};}catch{return {...defaultPresentation};}
}
export function moveHomeBlock(order:HomeBlock[],key:HomeBlock,direction:-1|1){const next=[...order],index=next.indexOf(key),target=index+direction;if(index<0||target<0||target>=next.length)return next;[next[index],next[target]]=[next[target],next[index]];return next;}
