import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import CatalogTrend from '../components/catalog-trend';
import SharedAnalysisSummary from '../components/shared-analysis-summary';
import InteractiveHistoryChart from '../components/interactive-history-chart';
import type {Game} from '../lib/analytics';
import type {Player} from '../lib/data';
test('catalog charts label the actual line and distinguish hits, misses, ties and missing values without relying on color',()=>{
 const html=renderToStaticMarkup(createElement(CatalogTrend,{player:{id:'2544',name:'LeBron James'} as Player,label:'Puntos',side:'over',competition:'regular',options:{market:'points',last:5,venue:'all',opponent:'all',minutes:0,side:'over'},a:{n:4,average:5,rate:.5,hits:2,pushes:1,line:5,recent:[8,3,5,null]}}));
 assert.match(html,/catalog-line-marker/);assert.match(html,/>5<\/text>/);for(const symbol of ['✓','×','='])assert.ok(html.includes('>'+symbol+'</text>'));
 assert.equal((html.match(/class="catalog-value-label"/g)??[]).length,3,'Only published values get a visible number; missing is never rendered as zero');assert.match(html,/trend-missing/);assert.match(html,/Consultar fecha, rival y resultado/);
});
test('shared selection summary names statistic, direction, sample and context and offers two distinct actions',()=>{
 const html=renderToStaticMarkup(createElement(SharedAnalysisSummary,{playerId:'1',games:[],market:'points',line:23.5,side:'under',sample:10,period:'Últimos 10',venue:'away',opponent:'BOS',context:'24 minutos mínimos · Sin compañero',onStart:()=>{}}));
 for(const label of ['Puntos','Menos de','23,5','10','Visitante','BOS','24 minutos mínimos','Conservar selección','Empezar mi análisis'])assert.ok(html.includes(label),label);
});
test('history charts retain direction, actual dates and one keyboard entry while distinguishing zero, tie and missing data',()=>{
 const games=[{date:'2026-12-01',opponent:'BOS',home:true,played:true,minutes:30,points:0},{date:'2026-12-02',opponent:'NYK',home:false,played:true,minutes:28,points:5},{date:'2026-12-03',opponent:'MIA',home:true,played:true,minutes:24,points:8},{date:'2026-12-04',opponent:'CLE',home:true,played:true,minutes:20,points:null}] as Game[];
 const html=renderToStaticMarkup(createElement(InteractiveHistoryChart,{games,market:'points',line:5,side:'under'}));
 assert.match(html,/Menos de/);assert.match(html,/3 PJ/);assert.match(html,/1 dic/);assert.match(html,/3 dic/);
 assert.equal((html.match(/tabindex="0" aria-pressed/g)??[]).length,1);
 assert.match(html,/2026-12-01[^"<]*0 Puntos[^"<]*cumple/);
 assert.match(html,/2026-12-02[^"<]*empate/);
 assert.match(html,/2026-12-03[^"<]*no cumple/);
 assert.doesNotMatch(html,/2026-12-04/);
});
