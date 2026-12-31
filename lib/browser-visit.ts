import {parsePlayerBrowser,playerBrowserPath,type BrowserMode} from './player-browser';
export type BrowserVisit={url:string;at:number;limit:number;selected:string[];compact:boolean;scroll:number;active?:string};
const lifetime=30*60*1000;
/** A bounded, tab-local return point. It never contains account or API data. */
export function decodeBrowserVisit(raw:string|null,url:string):BrowserVisit|null{
 try{
  const value=JSON.parse(raw??'null');
  if(!value||value.url!==url||typeof value.at!=='number'||!Number.isFinite(value.at))return null;
  if(!Number.isInteger(value.limit)||value.limit<1||value.limit>600||!Array.isArray(value.selected)||typeof value.compact!=='boolean'||typeof value.scroll!=='number'||!Number.isFinite(value.scroll))return null;
  return {url,at:value.at,limit:value.limit,selected:[...new Set(value.selected.filter((id:unknown):id is string=>typeof id==='string'&&/^\d{1,12}$/.test(id)))].slice(0,6) as string[],compact:value.compact,scroll:Math.min(100000,Math.max(0,value.scroll)),...(/^\d{1,10}$/.test(value.active??'')?{active:value.active}:{})};
 }catch{return null;}
}
export function savedBrowserPath(raw:string|null,mode:BrowserMode,now=Date.now()){
 try{const value=JSON.parse(raw??'null'),base=playerBrowserPath(mode,parsePlayerBrowser(new URLSearchParams(),mode));if(typeof value?.url!=='string'||value.url.length>1200||value.url.split('?')[0]!==base||!readBrowserVisit(raw,value.url,now))return null;const q=new URLSearchParams(value.url.split('?')[1]??''),path=playerBrowserPath(mode,parsePlayerBrowser(q,mode));return path+(q.get('tab')==='equipos'?(path.includes('?')?'&':'?')+'tab=equipos':'');}catch{return null;}
}
export function readBrowserVisit(raw:string|null,url:string,now=Date.now()):BrowserVisit|null{
 const visit=decodeBrowserVisit(raw,url);
 return visit&&now-visit.at<=lifetime&&visit.at<=now+5000?visit:null;
}
