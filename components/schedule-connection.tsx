import {calendarConnection} from '../lib/calendar-experience';
export default function ScheduleConnection({fetchedAt,status,failed=false,now}:{fetchedAt?:string|null;status?:string;failed?:boolean;now:number}){
 const connection=calendarConnection(fetchedAt,status,failed,now);
 return <div className="schedule-connection" data-state={connection.state}><i aria-hidden="true"/><span role="status">{connection.label}</span>{connection.at&&<time dateTime={connection.at} title="Última lectura de marcadores">{new Date(connection.at).toLocaleTimeString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',minute:'2-digit'})} ARG</time>}</div>;
}
