import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';

// Exercise the real production server over HTTP without external credentials or browser state.
const reservation=createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');
const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
const origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{stdio:['ignore','pipe','pipe'],env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});
let log='';for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-5000);});
const request=(path,options={})=>fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),...options});
try{
 const deadline=Date.now()+45000;let ready=false;
 while(Date.now()<deadline){if(server.exitCode!==null)throw Error('El servidor finalizó antes de estar listo.');try{const response=await request('/robots.txt');if(response.ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,300));}
 assert.ok(ready,'El servidor debe iniciar dentro del tiempo previsto.');
 const styles=new Set();
 for(const path of ['/','/?view=explore','/?view=markets','/?view=calendar','/?view=favorites','/login','/privacidad','/jugadores/lebron-james','/beta/prueba','/futbol']){
  const response=await request(path);assert.equal(response.status,200,path+' debe abrirse');
  const html=await response.text();assert.match(html,/<html[^>]*lang="es"/,path+' debe conservar el idioma');assert.match(html,/<title>[^<]*Statlane/i,path+' debe tener un título');assert.doesNotMatch(html,/Application error: a (?:client|server)-side exception/,path+' no debe mostrar una pantalla de error');
  for(const match of html.matchAll(/href="(\/_next\/static\/[^"?]+\.css[^" ]*)"/g))styles.add(match[1].replaceAll('&amp;','&'));
  console.log('✓ Página de producción: '+path);
 }
 assert.ok(styles.size,'Las páginas deben cargar sus estilos de producción.');
 await Promise.all([...styles].map(async path=>{const response=await request(path);assert.equal(response.status,200,'Estilos disponibles');assert.match(response.headers.get('content-type')??'',/text\/css/);}));
 for(const path of ['/comunidad','/perfil','/cuenta','/planes']){let response=await request(path);assert.ok([303,307,308].includes(response.status),path+' debe proteger la sesión');let location=response.headers.get('location')??'';if(path==='/perfil'){const destination=new URL(location,origin);assert.equal(destination.origin,origin);assert.equal(destination.pathname,'/comunidad');response=await request(destination.pathname+destination.search);assert.ok([303,307,308].includes(response.status));location=response.headers.get('location')??'';}assert.match(location,/\/login/);}
 for(const path of ['/api/community?view=search&search=NBA','/api/community?view=chat-status&channel=general&after=0','/api/account/presentation'])assert.equal((await request(path)).status,401,'Las consultas de comunidad requieren sesión');
 const icon=await request('/favicon.svg');assert.equal(icon.status,200);assert.match(await icon.text(),/<svg/);
 console.log('✓ Estilos, acceso a comunidad y recursos de navegación');
}catch(error){console.error(log);throw error;}finally{server.kill();await Promise.race([once(server,'exit'),new Promise(resolve=>setTimeout(resolve,5000))]);}
