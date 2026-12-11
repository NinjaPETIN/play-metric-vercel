export function trendGeometry(values:readonly (number|null)[],width=260,height=86,line?:number|null){
 const valid=values.filter((n):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0),max=Math.max(1,...valid,line??0)*1.1;
 const step=width/Math.max(1,values.length),points=values.map((n,i)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?{x:(i+.5)*step,y:height-n/max*height}:null);
 let open=false;const path=points.map(p=>{if(!p){open=false;return '';}const op=open?'L':'M';open=true;return `${op}${p.x.toFixed(2)},${p.y.toFixed(2)}`;}).join(' ');
 const sorted=[...valid].sort((a,b)=>a-b),quantile=(q:number)=>{const at=(sorted.length-1)*q,lower=Math.floor(at),a=sorted[lower]??0;return a+((sorted[Math.ceil(at)]??a)-a)*(at-lower);};
 const low=quantile(.25),high=quantile(.75);
 return {points,path,low:valid.length?low:null,high:valid.length?high:null,bandY:height-high/max*height,bandHeight:(high-low)/max*height};
}
