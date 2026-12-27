import assert from 'node:assert/strict';
import {join} from 'node:path';

export async function reviewOpenWindows(page,{width,output,label}){
 const previousViewport=page.viewportSize();
 if(width<=760)await page.setViewportSize({width,height:667});
 const windows=page.locator('dialog[open], [role=dialog]:visible'),previous=await page.locator('html').getAttribute('data-theme');
 assert.ok(await windows.count()>0,'The requested window actually opened: '+label);
 for(const theme of ['dark','light']){
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.waitForTimeout(250);
  for(const [i,window] of (await windows.all()).entries()){
   if(!await window.isVisible())continue;
   const bounds=await window.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,screenWidth:innerWidth,screenHeight:innerHeight,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth};});
   assert.ok(bounds.left>=-1&&bounds.top>=-1&&bounds.right<=bounds.screenWidth+1&&bounds.bottom<=bounds.screenHeight+1,label+' fits the visible viewport: '+JSON.stringify(bounds));
   assert.ok(bounds.scrollWidth<=bounds.clientWidth+2,label+' has no horizontal content overflow');
   await window.screenshot({path:join(output,'window-'+label+'-'+theme+'-'+width+'-'+i+'.png')});
   const close=window.locator('button[aria-label^="Cerrar"]').first();
   if(await close.count()){
    const scroll=await window.evaluate(e=>{const at=e.scrollTop;e.scrollTop=e.scrollHeight;return at;});
    await page.waitForTimeout(50);
    assert.equal(await close.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('dialog,[role=dialog]').getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>=p.top&&r.bottom<=p.bottom&&r.top>=0&&r.bottom<=innerHeight&&!!top&&e.contains(top);}),true,label+' keeps its close control reachable after scrolling');
    await window.evaluate((e,at)=>e.scrollTop=at,scroll);
   }
  }
 }
 await page.evaluate(t=>document.documentElement.dataset.theme=t,previous??'dark');await page.waitForTimeout(200);
 if(label==='descargar'&&(width===1440||width===390)){
  const dialog=page.locator('dialog.sl-share-dialog[open]');
  for(const format of ['Cuadrada','Vertical','Horizontal']){
   await dialog.getByRole('group',{name:'Formato de la imagen',exact:true}).getByRole('button',{name:format,exact:true}).click();
   const download=dialog.locator('.sl-share-download[aria-disabled=false]');await download.waitFor({timeout:20000}).catch(async error=>{console.log('EXPORT DIAGNOSTIC',await dialog.evaluate(e=>({state:e.dataset.exportState,fonts:document.fonts.status,width:e.querySelector('canvas')?.width,height:e.querySelector('canvas')?.height,message:e.querySelector('.sl-share-message')?.textContent})));throw error;});
   const preview=dialog.locator('.share-png-preview');await preview.waitFor();
   assert.equal(await dialog.evaluate(e=>{const a=e.querySelector('.sl-share-preview').getBoundingClientRect(),b=e.querySelector('.sl-share-options').getBoundingClientRect(),image=e.querySelector('.share-png-preview').getBoundingClientRect();return image.bottom<=a.bottom+1&&(innerWidth>760?b.left>=a.right:a.bottom<=b.top);}),true,'Export preview and controls never overlap');
   assert.equal(await preview.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest('dialog').getBoundingClientRect();return r.width>0&&r.left>=p.left&&r.right<=p.right+1;}),true,'The '+format+' PNG preview fits the export dialog');
   const saving=page.waitForEvent('download');await download.click();await (await saving).saveAs(join(output,'review-export-'+format+'-'+width+'.png'));
   await dialog.locator('.sl-share-body').evaluate(e=>e.scrollTop=e.scrollHeight);
   assert.equal(await dialog.getByRole('button',{name:'Cerrar tarjeta para compartir',exact:true}).evaluate(e=>{const r=e.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&!!top&&e.contains(top);}),true,'The export close button remains visible and clickable after scrolling');
   await dialog.screenshot({path:join(output,'window-descargar-'+format+'-'+width+'.png')});
  }
 }
 if(previousViewport)await page.setViewportSize(previousViewport);
}
