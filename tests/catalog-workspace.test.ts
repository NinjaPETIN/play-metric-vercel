import test from 'node:test';
import assert from 'node:assert/strict';
import {chartSpan,comparisonIds,historyChartRows,orderCatalogRows,toggleComparison,type CatalogRow} from '../lib/catalog-workspace';
import {analysisTabPath,readAnalysisTabs,rememberAnalysisTab,type AnalysisTab} from '../lib/analysis-tabs';
import {analysisSample} from '../lib/analysis-selection';
import {analyze,type Game} from '../lib/analytics';
import type {Player} from '../lib/data';
const game=(id:string,date:string,points:number,played=true):Game=>({gameId:id,date,points,played,minutes:30,team:'BOS',opponent:'NYK',home:true,rebounds:0,assists:0,threes:0});
test('table sorting preserves zero, puts unknown measurements last in both directions and leaves original order intact',()=>{
 const rows=[{p:{id:'1',name:'Uno'} as Player,m:'points',a:{n:10,average:0,line:0,rate:0,hits:0,pushes:0}},{p:{id:'2',name:'Dos'} as Player,m:'points',a:{n:10,average:null,line:null,rate:null,hits:null,pushes:null}},{p:{id:'3',name:'Tres'} as Player,m:'points',a:{n:5,average:30,line:25.5,rate:1,hits:5,pushes:0}}] as CatalogRow[];
 assert.deepEqual(orderCatalogRows(rows,'average','desc').map(r=>r.p.id),['3','1','2']);assert.deepEqual(orderCatalogRows(rows,'average','asc').map(r=>r.p.id),['1','3','2']);assert.deepEqual(orderCatalogRows(rows,'name','asc').map(r=>r.p.name),['Dos','Tres','Uno']);assert.deepEqual(rows.map(r=>r.p.id),['1','2','3']);
});
test('quick comparison limits unique player identities and permits removal when the selection is full',()=>{assert.deepEqual(comparisonIds('1,2,1,bad,3,4'),['1','2','3']);assert.deepEqual(toggleComparison(['1','2','3'],'4'),['1','2','3']);assert.deepEqual(toggleComparison(['1','2','3'],'2'),['1','3']);assert.deepEqual(toggleComparison(['1'],'../2'),['1']);});
test('a reversed chart span pins exactly the displayed encounters, preserves zero and never backfills exclusions',()=>{
 const games=[game('3','2026-12-03',30),game('1','2026-12-01',0),game('2','2026-12-02',10),game('4','2026-12-04',99,false)];
 const rows=historyChartRows(games,'points'),span=chartSpan(rows,1,0);assert.deepEqual(span.map(g=>g.gameId),['1','2']);assert.equal(analyze(span,'points',5).average,5);assert.equal(analyze(span,'points',5).median,5);assert.equal(analyze(span,'points',5).hits,1);assert.deepEqual(chartSpan(rows,0,99),[]);assert.deepEqual(chartSpan(rows,null,1),[]);assert.equal(historyChartRows(games,'steals').length,0);
 const selected=analysisSample(games,{excluded:['2'],sample:span.map(g=>g.gameId!),teammate:'',mode:'with'},10);assert.deepEqual(selected.games.map(g=>g.gameId),['1']);assert.equal(games[0].gameId,'3');
});
test('analysis tabs restore the selected context without external destinations, secret parameters or one-time sharing banners',()=>{
 const path=analysisTabPath('/jugadores/lebron-james?stat=points&season=2026&last=20&venue=away&line=0&side=under&sample=1,2&exclude=2&shared=1&token=secret');assert.ok(path);const q=new URL(path,'https://statlane.invalid').searchParams;assert.equal(q.get('last'),'20');assert.equal(q.get('line'),'0');assert.equal(q.get('sample'),'1,2');assert.equal(q.get('exclude'),'2');assert.equal(q.get('snapshot'),'1');assert.equal(q.has('token'),false);assert.equal(q.has('shared'),false);
 for(const bad of ['https://evil.test/jugadores/a?stat=points&season=2026','/jugadores/../cuenta?stat=points&season=2026','/jugadores/a?stat=bad&season=2026','/jugadores/a?stat=points&season=2026&line=NaN'])assert.equal(analysisTabPath(bad),null);
 const at=Date.now(),base={id:'1',name:'Uno',market:'points',path,at} as AnalysisTab;assert.equal(readAnalysisTabs(JSON.stringify([base,base])).length,1);assert.equal(readAnalysisTabs(JSON.stringify([{...base,at:at-8*86400000}]),at).length,0);assert.equal(readAnalysisTabs('broken').length,0);
 const tabs=Array.from({length:8},(_,i)=>({...base,id:String(i+1)}));assert.equal(rememberAnalysisTab(tabs,{...base,id:'9'}).length,8);assert.equal(rememberAnalysisTab(tabs,{...base,name:'Actualizado'}).find(tab=>tab.id===base.id)?.name,'Actualizado');assert.deepEqual(rememberAnalysisTab(tabs,{...base,name:'Actualizado'}).map(tab=>tab.id),tabs.map(tab=>tab.id));assert.equal(rememberAnalysisTab(tabs,{...base,name:'Actualizado'}).length,8);
});
