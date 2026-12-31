export type ActivityItem={id:string;kind:'games'|'bets'|'injuries'|'readings';text:string;href:string;at:number};
export type ActivitySnapshot={id:string;kind:ActivityItem['kind'];state:string;text:string;href:string;notify:boolean};
export const activityDefaults={games:true,bets:true,injuries:false,readings:true};
export function activityChanges(previous:ActivitySnapshot[]|null,next:ActivitySnapshot[],now=Date.now()):ActivityItem[]{
 if(!previous)return [];
 return next.flatMap(row=>{const before=previous.find(p=>p.id===row.id&&p.kind===row.kind);return before&&before.state!==row.state&&row.notify?[{id:row.kind+':'+row.id+':'+row.state,kind:row.kind,text:row.text.slice(0,220),href:row.href,at:now}]:[];});
}
export function readActivity(raw:string|null,now=Date.now()):ActivityItem[]{
 try{const data=JSON.parse(raw??'[]');if(!Array.isArray(data))return [];return data.filter((r):r is ActivityItem=>r&&['games','bets','injuries','readings'].includes(r.kind)&&typeof r.id==='string'&&r.id.length<250&&typeof r.text==='string'&&r.text.length<=220&&typeof r.href==='string'&&/^\/(?:partidos\/(?:\d{10}|espn-\d{1,12})|seguimiento\?tab=apuestas|mesa\?players=\d{1,10}|libreta)$/.test(r.href)&&typeof r.at==='number'&&Number.isFinite(r.at)&&r.at<=now+5000&&now-r.at<7*86400000).slice(0,40);}catch{return [];}
}
