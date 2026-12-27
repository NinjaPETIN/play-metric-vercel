export type BrowserVisit={url:string;at:number;limit:number;selected:string[];compact:boolean;scroll:number};
const lifetime=30*60*1000;
/** A bounded, tab-local return point. It never contains account or API data. */
export function decodeBrowserVisit(raw:string|null,url:string):BrowserVisit|null{
 try{
  const value=JSON.parse(raw??'null');
  if(!value||value.url!==url||typeof value.at!=='number'||!Number.isFinite(value.at))return null;
  if(!Number.isInteger(value.limit)||value.limit<1||value.limit>600||!Array.isArray(value.selected)||typeof value.compact!=='boolean'||typeof value.scroll!=='number'||!Number.isFinite(value.scroll))return null;
  return {url,at:value.at,limit:value.limit,selected:[...new Set(value.selected.filter((id:unknown):id is string=>typeof id==='string'&&/^\d{1,12}$/.test(id)))].slice(0,6) as string[],compact:value.compact,scroll:Math.min(100000,Math.max(0,value.scroll))};
 }catch{return null;}
}
export function readBrowserVisit(raw:string|null,url:string,now=Date.now()):BrowserVisit|null{
 const visit=decodeBrowserVisit(raw,url);
 return visit&&now-visit.at<=lifetime&&visit.at<=now+5000?visit:null;
}
