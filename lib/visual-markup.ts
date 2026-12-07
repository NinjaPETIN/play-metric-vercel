import {z} from 'zod';
export const markupColors={violet:'#bda6ff',green:'#60d8b4',red:'#ff829c'} as const;
const point=z.tuple([z.number().int().min(0).max(100),z.number().int().min(0).max(100)]);
export const markupSchema=z.object({note:z.string().max(180),paths:z.array(z.object({points:z.array(point).min(2).max(20),color:z.enum(['violet','green','red']),arrow:z.boolean()}).strict()).max(6)}).strict();
export type VisualMarkup=z.infer<typeof markupSchema>;
export const emptyMarkup:VisualMarkup={note:'',paths:[]};
export function readMarkup(raw:string|null|undefined):VisualMarkup{try{if(!raw||raw.length>2600)return emptyMarkup;const result=markupSchema.safeParse(JSON.parse(raw));return result.success?result.data:emptyMarkup;}catch{return emptyMarkup;}}
export function compactPoints(points:Array<[number,number]>):Array<[number,number]>{if(points.length<=20)return points;return Array.from({length:20},(_,i)=>points[Math.round(i*(points.length-1)/19)]);}
export function drawMarkup(ctx:CanvasRenderingContext2D,markup:VisualMarkup,x:number,y:number,width:number,height:number){
 for(const path of markup.paths){ctx.save();ctx.strokeStyle=markupColors[path.color];ctx.fillStyle=markupColors[path.color];ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();path.points.forEach(([px,py],i)=>{if(i)ctx.lineTo(x+px/100*width,y+py/100*height);else ctx.moveTo(x+px/100*width,y+py/100*height);});ctx.stroke();if(path.arrow){const a=path.points.at(-2)!,b=path.points.at(-1)!,angle=Math.atan2((b[1]-a[1])*height,(b[0]-a[0])*width),px=x+b[0]/100*width,py=y+b[1]/100*height;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-18*Math.cos(angle-.5),py-18*Math.sin(angle-.5));ctx.lineTo(px-18*Math.cos(angle+.5),py-18*Math.sin(angle+.5));ctx.closePath();ctx.fill();}ctx.restore();}
}
export async function downloadCanvas(canvas:HTMLCanvasElement,name:string){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('No pudimos crear la imagen.');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
export async function drawCourtSnapshot(ctx:CanvasRenderingContext2D,source:SVGSVGElement,x:number,y:number,w:number,h:number){
 const clone=source.cloneNode(true) as SVGSVGElement;clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','940');clone.setAttribute('height','500');clone.querySelectorAll('animate,animateMotion,.court-flight-ball').forEach(node=>node.remove());
 const original=[source,...source.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
 // Keep source colors; external styles and player photos are not needed to render this SVG.
 copies.forEach((node,i)=>{if(node instanceof SVGElement&&original[i])node.style.color=getComputedStyle(original[i]).color;});
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));try{const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('Cancha no disponible'));image.src=url;});ctx.drawImage(image,x,y,w,h);}finally{URL.revokeObjectURL(url);}
}
