import assert from 'node:assert/strict';
import test from 'node:test';
import {affiliateEstimate,affiliateMonths,affiliateCsv} from '../lib/affiliate-insights';
import type {AffiliatePayment} from '../lib/affiliate-types';
const payment=(extra:Partial<AffiliatePayment>={}):AffiliatePayment=>({id:'p',reference:'private-reference',plan:'pro',paidAt:'2026-12-01T12:00:00Z',collected:499,costs:50,refunded:0,net:449,commission:314,availableAt:'2026-12-31T12:00:00Z',first:true,...extra});
test('affiliate simulator rounds each first-payment share before multiplying and clamps invalid inputs',()=>{
 assert.deepEqual(affiliateEstimate('pro',25,0,50),{count:25,collected:499,net:449,perCustomer:314,total:7850,platform:3375});
 assert.equal(affiliateEstimate('elite',25,0,50).total,16600);
 assert.equal(affiliateEstimate('elite',1,20,50).net,749);
 assert.equal(affiliateEstimate('pro',10,0,500).total,0);
 assert.equal(affiliateEstimate('pro',NaN,Infinity,NaN).count,0);
 assert.equal(affiliateEstimate('pro',-10,-1,-100).total,0);
 assert.equal(affiliateEstimate('pro',100000,100,0).count,10000);
});
test('monthly reports use Argentina calendar boundaries, include zero months and exclude future or invalid records',()=>{
 const months=affiliateMonths([payment(),payment({paidAt:'2026-12-01T01:00:00Z',commission:200}),payment({paidAt:'2026-12-31T23:00:00Z'}),payment({paidAt:'invalid'})],new Date('2026-12-12T15:00:00Z'));
 assert.equal(months.length,6);assert.equal(months[0].key,'2026-07');
 assert.equal(months.at(-1)?.commission,314);assert.equal(months.at(-2)?.commission,200);
 assert.equal(months.at(-1)?.customers,1);
});
test('member reports include financial entries without exposing private payment references',()=>{
 const csv=affiliateCsv([payment()]);assert.match(csv,/3.14/);assert.doesNotMatch(csv,/private-reference/);assert.ok(csv.startsWith('\uFEFF'));
});
