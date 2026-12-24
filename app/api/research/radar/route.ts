import {cachedNbaRead,forceNbaRead} from '../../../../lib/read-cache';
import {loadDashboard} from '../../../../lib/provider';
import {publicCatalog} from '../../../../lib/public-access';
import {defaultCatalogOptions} from '../../../../lib/catalog-summary';
export async function GET(request:Request){const last=Number(new URL(request.url).searchParams.get('last')??5);if(![5,10,20].includes(last))return Response.json({error:'Muestra no válida.'},{status:400});try{const data=await cachedNbaRead('research:radar:'+last,async()=>{const source=await loadDashboard(undefined,'regular',true);return publicCatalog({...source,teamGames:[]},{...defaultCatalogOptions,last,market:'all'});},forceNbaRead(request));return Response.json(data,{headers:{'Cache-Control':'public, max-age=30, stale-while-revalidate=30'}});}catch{return Response.json({error:'No pudimos actualizar Radar. Volvé a intentar.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
