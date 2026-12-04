export type ChatSize={width:number;height:number};
export function chatSize(value:string|null):ChatSize|null{
 try{const size:unknown=JSON.parse(value??'null');if(!size||typeof size!=='object')return null;const {width,height}=size as Partial<ChatSize>;return typeof width==='number'&&typeof height==='number'&&Number.isFinite(width)&&Number.isFinite(height)?{width:Math.max(340,Math.min(720,Math.round(width))),height:Math.max(380,Math.min(900,Math.round(height)))}:null;}catch{return null;}
}
export function chatCursor(value:string|null){const n=Number(value);return Number.isSafeInteger(n)&&n>0?n:0;}
