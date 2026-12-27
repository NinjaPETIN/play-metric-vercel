import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForCardFonts} from '../lib/card-readiness';
test('card generation proceeds when fonts resolve, fail, or never finish loading',async()=>{
 await waitForCardFonts(Promise.resolve(),20);
 await waitForCardFonts(Promise.reject(new Error('Unavailable font')),20);
 let ready=false;await waitForCardFonts(new Promise(()=>{}),10).then(()=>{ready=true;});assert.equal(ready,true);
});
