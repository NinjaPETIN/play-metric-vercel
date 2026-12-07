export function snowfallState({enabled,reduced,savingData,visible}:{enabled:boolean;reduced:boolean;savingData:boolean;visible:boolean}){
 if(!enabled)return 'off';
 if(!visible)return 'paused';
 return reduced||savingData?'settled':'falling';
}
// Stable distribution starts across the entire viewport; animation never updates React.
export function snowParticles(compact:boolean){return Array.from({length:compact?32:64},(_,i)=>{
 const duration=12+i%13;
 return {id:i,x:(i*43+3)%100,y:(i*37+11)%96,size:i%6===0?9+i%4:2+i%4,flake:i%6===0,duration,delay:-duration*((i*31+17)%100)/100,drift:(i%2?-1:1)*(18+i*7%42),opacity:.38+(i%5)*.1};
});}
