import type {Game} from './analytics';
export const shotBatchSize=4;
export function shotSampleKeys(games:Game[]){return [...new Set(games.filter(g=>g.played&&g.minutes>0).map(g=>g.gameId??g.date))];}
export function selectShotGames(games:Game[],raw:string){const keys=raw.split(',');if(!keys.length||keys.length>shotBatchSize||keys.some(k=>!/^\d{1,12}$|^20\d{2}-\d{2}-\d{2}$/.test(k))||new Set(keys).size!==keys.length)throw Error('Muestra de tiros no válida.');const byKey=new Map(games.map(g=>[g.gameId??g.date,g]));if(keys.some(k=>!byKey.has(k)))throw Error('Hay partidos que no pertenecen a este historial.');return keys.map(k=>byKey.get(k)!);}
export function shotZone(x:number,y:number,value:number){if(value===3)return y<=14&&(x<5||x>45)?'corner':'arc';const distance=Math.hypot(x-25,y);return distance<=4?'rim':Math.abs(x-25)<=8&&y<=14?'paint':'mid';}
