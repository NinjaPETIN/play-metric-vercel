import type {Client} from '@libsql/client';
import {BackgroundNotificationStore} from './background-notification-store';
import {notificationQuiet,type NotificationSubscription,type BackgroundEvent} from './background-notifications';
import {NotebookStore} from './notebook-store';
import {ReadingJournalStore} from './reading-journal-store';
import {readingObservation} from './reading-observation';
import {reviewReading} from './reading-journal';
import type {notebookInputs} from './notebook-feed';
export async function runBackgroundNotifications(db:Client,inputs:()=>ReturnType<typeof notebookInputs>,push:(device:NotificationSubscription,count:number)=>Promise<void>,now=Date.now()){
 const store=new BackgroundNotificationStore(db),lock=await store.lock(now);if(!lock)return {skipped:true,processed:0,events:0,sent:0,errors:0};const result={skipped:false,processed:0,events:0,sent:0,errors:0};
 try{const users=await store.users();if(!users.length)return result;const {data,calendar,injuries,quality}=await inputs(),calendarAge=now-Date.parse(calendar.fetchedAt),calendarKnown=calendarAge>=-300000&&calendarAge<30*60000&&!(calendar as {dataStale?:boolean}).dataStale,injuryAge=now-Date.parse(injuries?.fetchedAt??''),injuryKnown=!!injuries&&injuryAge>=-300000&&injuryAge<30*60000;
 for(const {user,preferences:p} of users){try{if(!(await store.preferences(user)).preferences.enabled)continue;const rows=(await new NotebookStore(db).list(user)).filter(r=>r.pick.season===data.season&&Date.parse(r.pick.game.startsAt)>=now-2*86400000&&Date.parse(r.pick.game.startsAt)<=now+7*86400000).slice(0,30);let count=0;const transition=async(id:string,state:string,kind:BackgroundEvent['kind'],text:string,notify=true)=>{if(await store.transition(user,id,state,notify?{kind,text:text.slice(0,220),href:'/libreta'}:null,now))count++;};
 if(p.data)await transition('data',quality.status,'data',quality.status==='pending'?'Hay partidos con estadísticas pendientes de importar.':'La actualización de estadísticas necesita una nueva comprobación.',quality.status!=='ready');
 for(const row of rows){const fixture=calendar.games.find(g=>g.id===row.pick.game.id&&g.home===row.pick.game.home&&g.away===row.pick.game.away),journalStore=new ReadingJournalStore(db);
 if(p.schedule&&calendarKnown&&fixture){const state=JSON.stringify([fixture.startsAt,/cancel|postpon|suspend|posterg/i.test(fixture.statusText)?fixture.statusText:fixture.status]);await transition('schedule:'+row.pick.game.id,state,'schedule','Cambió el horario o estado de '+fixture.away+' vs. '+fixture.home+'.');}
 if(p.availability&&injuryKnown){const status=injuries!.players.find(v=>v.playerId===row.pick.player.id)?.status??'not-listed';await transition('availability:'+row.pick.player.id,status,'availability',status==='not-listed'?row.pick.player.name+' ya no figura en el reporte de disponibilidad.':row.pick.player.name+': '+status+'.');}
 if(p.conditions&&calendarKnown){const observation=readingObservation(row.pick,data,calendar,injuryKnown?injuries:null,quality.status==='ready',null,now),journal=await journalStore.observe(user,row.key,observation),review=reviewReading(row.pick,journal.rules,observation);if(review.state!=='unknown')await transition('conditions:'+row.key,JSON.stringify([review.state,review.reasons]),'conditions',row.pick.player.name+': '+review.reasons.join(' '),review.state==='review');}
 }
 result.events+=count;result.processed++;const fresh=(await store.preferences(user)).preferences;if(!fresh.enabled||!fresh.push||notificationQuiet(fresh,now))continue;const pending=(await store.list(user,now)).filter(e=>now-Date.parse(e.at)<86400000&&fresh[e.kind]),devices=await store.devices(user,now);
 for(const device of devices){const unread=pending.filter(e=>Date.parse(e.at)>Date.parse(device.lastAt));if(!unread.length)continue;try{const current=(await store.preferences(user)).preferences;if(!current.enabled||!current.push||notificationQuiet(current,now))break;const deliverable=unread.filter(e=>current[e.kind]);if(!deliverable.length)continue;await push(device,deliverable.length);await store.delivered(device,unread[0].at);result.sent++;}catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await store.unsubscribe(user,device.subscription.endpoint);else result.errors++;}}
 }catch{result.errors++;}}
 return result;
 }catch(error){result.errors++;throw error;}finally{try{await db.execute({sql:'insert into provider_cache(key,payload,expires_at) values(?,?,?) on conflict(key) do update set payload=excluded.payload,expires_at=excluded.expires_at',args:['sl:notification-health:v1',JSON.stringify({...result,checkedAt:new Date(now).toISOString()}),new Date(now+365*86400000).toISOString()]});}finally{await store.unlock(lock);}}
}
