import {sendNotification} from 'web-push';
import {collectorOnly} from '../../../../../lib/service-access';
import {databaseClient} from '../../../../../lib/database-env';
import {notebookInputs} from '../../../../../lib/notebook-feed';
import {runBackgroundNotifications} from '../../../../../lib/background-notification-runner';
import {siteOrigin} from '../../../../../lib/site-metadata';
export const maxDuration=300;
export async function POST(){const denied=await collectorOnly();if(denied)return denied;try{const result=await runBackgroundNotifications(databaseClient(),notebookInputs,async(device,count)=>{const publicKey=process.env.WEB_PUSH_PUBLIC_KEY,privateKey=process.env.WEB_PUSH_PRIVATE_KEY;if(!publicKey||!privateKey)throw Error('Push no configurado');await sendNotification(device.subscription,JSON.stringify({binding:device.id,title:'Statlane',body:count===1?'Tenés una novedad en tus análisis.':'Tenés '+count+' novedades en tus análisis.',href:'/libreta'}),{TTL:300,urgency:'normal',topic:'statlane-notices',timeout:10000,vapidDetails:{subject:siteOrigin(),publicKey,privateKey}});});return Response.json(result,{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'La revisión en segundo plano quedó pendiente.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
