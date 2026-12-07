import {readCommercialSettings} from '../../../lib/commercial-store';
import {publicCommercial} from '../../../lib/commercial-settings';
export const dynamic='force-dynamic';
export async function GET(){return Response.json(publicCommercial(await readCommercialSettings()),{headers:{'Cache-Control':'public, max-age=15, stale-while-revalidate=15'}});}
