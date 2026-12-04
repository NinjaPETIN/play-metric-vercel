/** Wrap complete text; long unbroken words are split instead of clipped. */
export function wrapCardText(text:string,maxWidth:number,measure:(text:string)=>number){
 if(!Number.isFinite(maxWidth)||maxWidth<=0)return [];
 const lines:string[]=[];let line='';
 for(const word of text.trim().split(/\s+/).filter(Boolean)){
  const candidate=line?line+' '+word:word;if(measure(candidate)<=maxWidth){line=candidate;continue;}
  if(line){lines.push(line);line='';}
  for(const character of word){if(line&&measure(line+character)>maxWidth){lines.push(line);line='';}line+=character;}
 }
 if(line)lines.push(line);return lines;
}
