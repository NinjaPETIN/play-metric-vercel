import {test} from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {profileCrop} from '../lib/community-image-crop';
import {normalizeProfileImage} from '../lib/community-image';
test('profile crop preserves ratio and clamps zoom and position inside the original image',()=>{
 for(const [w,h] of [[4000,3000],[800,1600],[500,500]])for(const ratio of [1,3])for(const zoom of [0,1,2,7])for(const position of [-10,50,110]){
  const c=profileCrop(w,h,ratio,zoom,position,position);assert.ok(c.sx>=0&&c.sy>=0);assert.ok(c.sx+c.width<=w+.0001);assert.ok(c.sy+c.height<=h+.0001);assert.ok(Math.abs(c.width/c.height-ratio)<.0001);
 }
 assert.throws(()=>profileCrop(0,300,1,1,50,50));assert.throws(()=>profileCrop(NaN,300,1,1,50,50));
});
test('profile images decode and re-encode as bounded static WebP without metadata; invalid images and SVG are rejected',async()=>{
 const png=await sharp({create:{width:900,height:600,channels:3,background:'#7466e9'}}).withMetadata({orientation:6}).png().toBuffer();
 const data='data:image/png;base64,'+png.toString('base64');
 for(const slot of ['avatar','banner'] as const){const result=await normalizeProfileImage(data,slot),meta=await sharp(result.bytes).metadata();assert.equal(meta.format,'webp');assert.equal(meta.width,slot==='avatar'?480:1500);assert.equal(meta.height,slot==='avatar'?480:500);assert.equal(meta.exif,undefined);assert.equal(meta.orientation,undefined);assert.match(result.revision,/^[a-f0-9]{64}$/);}
 await assert.rejects(normalizeProfileImage('data:image/svg+xml;base64,PHN2Zz4=','avatar'));
 await assert.rejects(normalizeProfileImage('data:image/png;base64,YmFk','avatar'));
 await assert.rejects(normalizeProfileImage('https://example.com/photo.png','avatar'));
 await assert.rejects(normalizeProfileImage('data:image/png;base64,'+Buffer.alloc(230000).toString('base64'),'avatar'));
});
