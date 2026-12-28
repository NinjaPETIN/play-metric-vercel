export type HomeReturn={player:string;scroll:number;at:number};
export function readHomeReturn(raw:string|null,now=Date.now()):HomeReturn|null{
 try{const v=JSON.parse(raw??'null');return v&&typeof v.player==='string'&&/^\d{1,10}$/.test(v.player)&&Number.isFinite(v.scroll)&&v.scroll>=0&&v.scroll<=1e6&&Number.isFinite(v.at)&&v.at<=now+60000&&now-v.at<30*60000?{player:v.player,scroll:v.scroll,at:v.at}:null;}catch{return null;}
}
