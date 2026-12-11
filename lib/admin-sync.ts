import {database} from './database-env';
import {requireCodeAdmin} from './pro-codes';
import {summarizeAdminSync} from './admin-sync-types';
export async function readAdminSync(deps={authorize:requireCodeAdmin,db:database},now=Date.now()){
 await deps.authorize();
 const rows=await deps.db.prepare("select key,payload from provider_cache where key in ('pm:sync:regular','pm:sync:calendar')").all<{key:string;payload:string}>();
 return summarizeAdminSync(rows.results,now);
}
