import {readAdminSync} from '../../../../lib/admin-sync';
export const dynamic='force-dynamic';
export async function GET(){const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};try{return Response.json(await readAdminSync(),{headers});}catch(error){const code=(error as {status?:number}).status,status=code===401||code===403?code:503;return Response.json({error:status===503?'No pudimos comprobar las actualizaciones.':'Acceso restringido.'},{status,headers});}}
