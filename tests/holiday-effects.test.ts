import test from 'node:test';
import assert from 'node:assert/strict';
import {snowfallState,snowParticles} from '../lib/holiday-effects';
const on={enabled:true,reduced:false,savingData:false,visible:true};
test('seasonal snow stays visible, settles for reduced motion or data saving and pauses in background tabs',()=>{
 assert.equal(snowfallState(on),'falling');assert.equal(snowfallState({...on,enabled:false}),'off');
 for(const patch of [{reduced:true},{savingData:true}])assert.equal(snowfallState({...on,...patch}),'settled');
 assert.equal(snowfallState({...on,visible:false}),'paused');assert.equal(snowfallState({...on,enabled:false,visible:false}),'off');
});
test('snow starts evenly through the viewport with a bounded, deterministic mobile budget',()=>{
 const mobile=snowParticles(true),desktop=snowParticles(false);assert.equal(mobile.length,32);assert.equal(desktop.length,64);assert.deepEqual(snowParticles(false),desktop);
 for(const p of desktop){assert.ok(p.x>=0&&p.x<100);assert.ok(p.y>=0&&p.y<100);assert.ok(p.size>=2&&p.size<=12);assert.ok(p.duration>=12&&p.duration<=24);assert.ok(p.delay<=0&&p.delay>-p.duration);assert.ok(p.opacity>=.38&&p.opacity<=.8);assert.ok(Math.abs(p.drift)<=60);}
 assert.equal(new Set(mobile.map(p=>Math.floor(p.y/20))).size,5);assert.equal(new Set(mobile.map(p=>Math.floor(-p.delay/p.duration*5))).size,5);
});
