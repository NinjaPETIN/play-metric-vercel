/** Shared chart keyboard behavior: bounded navigation; Escape is handled as clear. */
export function chartKeyIndex(key:string,index:number,length:number){
 if(!length||!['ArrowLeft','ArrowRight','Home','End'].includes(key))return null;
 return key==='Home'?0:key==='End'?length-1:Math.max(0,Math.min(length-1,index+(key==='ArrowRight'?1:-1)));
}
