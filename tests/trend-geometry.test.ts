import test from 'node:test';import assert from 'node:assert/strict';import {trendGeometry} from '../lib/trend-geometry';
test('trend lines preserve missing games as gaps and keep coordinates in the chart',()=>{
 const chart=trendGeometry([10,20,null,30,0]);assert.equal((chart.path.match(/M/g)??[]).length,2);assert.equal(chart.points[2],null);assert.equal(chart.points[4]?.y,86);assert.ok(chart.points.filter(Boolean).every(p=>p!.x>=0&&p!.x<=260&&p!.y>=0&&p!.y<=86));
});
test('habitual band is calculated from the sample without inventing unavailable results',()=>{
 assert.deepEqual([trendGeometry([10,20,30,40]).low,trendGeometry([10,20,30,40]).high],[17.5,32.5]);assert.equal(trendGeometry([null,null]).low,null);assert.equal(trendGeometry([]).path,'');assert.equal(trendGeometry([null]).points[0],null);
});
