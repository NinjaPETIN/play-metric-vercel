export type AdminSyncFeed={feed:'regular'|'calendar';label:string;status:'ready'|'failed'|'pending'|'stale'|'unknown';checkedAt:string|null;verified:number;pending:number};
export type AdminSyncStatus={checkedAt:string;status:AdminSyncFeed['status'];feeds:AdminSyncFeed[]};
export function summarizeAdminSync(rows:{key:string;payload:string}[],now=Date.now()):AdminSyncStatus{
 const feeds=(['regular','calendar'] as const).map(feed=>{
  let report:Record<string,unknown>={};try{const parsed=JSON.parse(rows.find(r=>r.key==='pm:sync:'+feed)?.payload??'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))report=parsed;}catch{}
  const stamp=typeof report.checkedAt==='string'?Date.parse(report.checkedAt):NaN,valid=Number.isFinite(stamp)&&stamp<=now+300000;
  const count=(v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=500?v:0;
  const pending=count(report.failed),verified=count(report.updated);
  const validCount=(v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=500;
  const status:AdminSyncFeed['status']=!valid||!['ready','partial','failed'].includes(String(report.status))||!validCount(report.failed)||!validCount(report.updated)?'unknown':now-stamp>45*60000?'stale':report.status==='failed'?'failed':pending||report.status==='partial'?'pending':report.status==='ready'?'ready':'unknown';
  return {feed,label:feed==='regular'?'Estadísticas de jugadores':'Calendario y resultados',status,checkedAt:valid?new Date(stamp).toISOString():null,pending,verified};
 });
 const priority:AdminSyncFeed['status'][]=['failed','pending','stale','unknown','ready'];
 return {checkedAt:new Date(now).toISOString(),status:priority.find(s=>feeds.some(f=>f.status===s))!,feeds};
}
