import {readAdminOverview} from '../../../../lib/admin-overview';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{return Response.json(await readAdminOverview(Number(new URL(request.url).searchParams.get('days')??7)),{headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});}catch(error){const status=(error as {status?:number}).status??503;return Response.json({error:status===503?'No pudimos consultar las métricas. Reintentá en un momento.':(error as Error).message},{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});}}
