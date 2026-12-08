export function snowfallState({enabled,visible}:{enabled:boolean;visible:boolean}){
 if(!enabled)return 'off';
 if(!visible)return 'paused';
 return 'falling';
}
// Stable distribution starts across the entire viewport; animation never updates React.
export function snowParticles(compact:boolean){return Array.from({length:compact?32:64},(_,i)=>{
 const duration=18+i%13;
 return {id:i,x:i%3===0?(i%2?92+i%7:1+i%7):(i*43+3)%100,y:(i*37+11)%96,size:i%6===0?9+i%4:2+i%4,flake:i%6===0,duration,delay:-duration*((i*31+17)%100)/100,drift:(i%2?-1:1)*(18+i*7%42),opacity:.48+(i%5)*.075};
});}
