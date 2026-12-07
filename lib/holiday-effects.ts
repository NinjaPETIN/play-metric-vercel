export const snowPreferenceKey='statlane:holiday:snow';
export function snowfallState({enabled,hidden,preference,reduced,focused,savingData,visible}:{enabled:boolean;hidden:boolean;preference:boolean;reduced:boolean;focused:boolean;savingData:boolean;visible:boolean}){if(!enabled||hidden||!preference||reduced||focused||savingData)return 'off';return visible?'falling':'paused';}
// Fixed seed: no hydration mismatch, random timers or per-frame React updates.
export function snowParticles(compact:boolean){return Array.from({length:compact?12:24},(_,i)=>({id:i,x:(i*43+7)%100,size:i%5===0?10+(i%3):3+(i%3),flake:i%5===0,duration:15+i%11,delay:-(i*7%25),drift:(i%2?-1:1)*(15+i*3%45),opacity:.2+(i%4)*.09}));}
