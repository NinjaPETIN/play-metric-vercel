// Read-only production-build audit. No support submissions, accounts or emails are created.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
const reservation=createServer();reservation.listen(0,'localhost');await once(reservation,'listening');const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const origin='http://localhost:'+port,server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','localhost','--port',String(port)],{stdio:'ignore',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});
const get=path=>fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(20000)});
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await get('/robots.txt')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}assert.ok(ready);
 const links=new Set();
 for(const path of ['/','/login','/login/registro','/login/recuperar','/privacidad','/terminos','/cookies','/ayuda','/planes','/partners']){
  const response=await get(path);assert.equal(response.status,200,path);assert.ok(response.headers.get('content-security-policy')?.includes('nonce-'),'CSP enforced');assert.match(response.headers.get('strict-transport-security')??'',/max-age=31536000/);assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('x-frame-options'),'DENY');
  const html=await response.text();assert.match(html,/<html[^>]*lang="es"/);assert.match(html,/<meta name="description"/);assert.doesNotMatch(html,/Application error: a (?:client|server)-side exception/);
  for(const match of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#]*)"/g)){const href=match[1].replaceAll('&amp;','&');if(!href.startsWith('//')&&!href.startsWith('/auth/'))links.add(href);}
 }
 for(const path of links){const response=await get(path);assert.ok(response.status>=200&&response.status<400,path+' '+response.status);}
 const missing=await get('/missing-launch-audit-page');assert.equal(missing.status,404);
 const blocked=await fetch(origin+'/api/support',{method:'POST',headers:{origin:'https://outside.example','Content-Type':'application/json'},body:'{}'});assert.equal(blocked.status,403);assert.match(blocked.headers.get('cache-control')??'',/no-store/);
 const invalid=await fetch(origin+'/api/support',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'});assert.equal(invalid.status,400,'Same-origin public requests reach validation without registering anything');
 console.log('PASS launch HTTP: 10 public pages, '+links.size+' internal links, CSP/HSTS/security headers, descriptions, 404 and support origin/validation');
}finally{server.kill();await Promise.race([once(server,'exit'),new Promise(r=>setTimeout(r,5000))]);}
