import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NextRequest} from 'next/server';
import {contentSecurityPolicy,ticketOcrAsset,ticketOcrPolicy} from '../lib/content-security';
import {proxy} from '../proxy';
test('OCR assets have a narrowly bounded public worker policy while pages retain nonce-based script execution',async()=>{
 for(const name of ['worker.min.js','eng.traineddata.gz','tesseract-core-lstm.wasm','tesseract-core-simd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm.js'])assert.ok(ticketOcrAsset('/ocr/'+name,'GET'));
 for(const path of ['/api/account/bets','/ocr/custom.js','/ocr/../api/account/bets','/ocr/worker.min.js/other'])assert.equal(ticketOcrAsset(path,'GET'),false);assert.equal(ticketOcrAsset('/ocr/worker.min.js','POST'),false);
 const r=await proxy(new NextRequest('https://statlane.test/ocr/worker.min.js'));assert.equal(r.status,200);assert.match(r.headers.get('cache-control')!,/^public/);assert.equal(r.headers.get('content-security-policy'),ticketOcrPolicy());assert.match(ticketOcrPolicy(),/'wasm-unsafe-eval'/);assert.ok(!ticketOcrPolicy().includes("'unsafe-eval'"));assert.match(ticketOcrPolicy(),/connect-src 'self'/);
 const page=contentSecurityPolicy('test-nonce');assert.match(page,/worker-src 'self'/);assert.match(page,/'nonce-test-nonce' 'strict-dynamic'/);assert.ok(!page.includes('wasm-unsafe-eval'));assert.ok(!page.includes("'unsafe-eval'"));
});
