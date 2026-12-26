// Real components, synthetic accounts, disposable database; no production account writes.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {createClient} from '@libsql/client';
import {chromium} from 'playwright';
import {defaultCommercial} from '../lib/commercial-settings.ts';
import {calendar,game,box,mockBrowserData} from './browser-fixtures.mjs';
import {verifyLiveCourt} from './verify-live-court.mjs';
import {verifyPublicProduct} from './verify-public-product.mjs';
import {verifyAccountStudio} from './verify-account-studio.mjs';
import {verifyCommercial} from './verify-commercial.mjs';
import {verifySecondaryWorkspaces} from './verify-secondary-workspaces.mjs';
const directory=await mkdtemp(join(tmpdir(),'statlane-account-')),dbPath=join(directory,'qa.db'),db=createClient({url:'file:'+dbPath});await db.execute('create table provider_cache(key text primary key,payload text not null,expires_at text not null)');for(const [key,payload]of [['sl:commercial:v1',{...defaultCommercial,holiday:'on'}],['nba_calendar',calendar],['pm:live:espn:v1',{games:[game],fetchedAt:new Date().toISOString(),checkedAt:'2100-01-01T00:00:00Z',failed:false}],['pm:box:v1:'+game.id,{data:box,fetchedAt:new Date().toISOString(),checkedAt:'2100-01-01T00:00:00Z',failed:false}]])await db.execute({sql:'insert into provider_cache values(?,?,?)',args:[key,JSON.stringify(payload),'2100-01-01T00:00:00Z']});db.close();
const reservation=createServer();reservation.listen(0,'localhost');await once(reservation,'listening');const port=reservation.address().port;await new Promise(r=>reservation.close(r));const origin='http://localhost:'+port,output=resolve('.test-results/account-refresh');await mkdir(output,{recursive:true});const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','localhost','--port',String(port)],{env:{...process.env,TURSO_DATABASE_URL:'file:'+dbPath,TURSO_AUTH_TOKEN:'',NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:''},stdio:['ignore','pipe','pipe']});let logs='',browser;for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-8000));
try{let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin+'/robots.txt')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}assert.ok(ready);browser=await chromium.launch();const widths=process.env.ACCOUNT_WIDTHS?process.env.ACCOUNT_WIDTHS.split(',').map(Number):[1440,1024,768,390,320];for(const width of widths){const context=await browser.newContext({viewport:{width,height:1000},isMobile:width<=760,hasTouch:width<=760,acceptDownloads:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));try{await mockBrowserData(page);await verifyAccountStudio({page,width,origin,output});await verifyCommercial({page,width,origin,output});await verifySecondaryWorkspaces({page,width,origin,output});if(process.env.PRODUCT_REVIEW){await page.unrouteAll({behavior:'ignoreErrors'});await mockBrowserData(page);await verifyPublicProduct({page,width,origin,output});await verifyLiveCourt({page,width,origin,output});}assert.deepEqual(errors,[]);}catch(error){await page.screenshot({path:join(output,'failure-'+width+'.png'),fullPage:true}).catch(()=>{});console.error(logs);throw error;}finally{await context.close();}}}finally{await browser?.close();server.kill();await once(server,'exit').catch(()=>{});const target=resolve(directory);assert.equal(dirname(target),resolve(tmpdir()));assert.ok(basename(target).startsWith('statlane-account-'));await rm(target,{recursive:true,force:true,maxRetries:12,retryDelay:50});}
