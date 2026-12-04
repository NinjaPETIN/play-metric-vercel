import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import CatalogTrend from '../components/catalog-trend';
import SharedAnalysisSummary from '../components/shared-analysis-summary';
import type {Player} from '../lib/data';
test('catalog charts label the actual line and distinguish hits, misses, ties and missing values without relying on color',()=>{
 const html=renderToStaticMarkup(createElement(CatalogTrend,{player:{id:'2544',name:'LeBron James'} as Player,label:'Puntos',side:'over',competition:'regular',options:{market:'points',last:5,venue:'all',opponent:'all',minutes:0,side:'over'},a:{n:4,average:5,rate:.5,hits:2,pushes:1,line:5,recent:[8,3,5,null]}}));
 assert.match(html,/catalog-line-marker/);assert.match(html,/>5<\/text>/);for(const symbol of ['✓','×','='])assert.ok(html.includes('>'+symbol+'</text>'));
 assert.match(html,/trend-missing/);assert.match(html,/Consultar fecha, rival y resultado/);
});
test('shared selection summary names statistic, direction, sample and context and offers two distinct actions',()=>{
 const html=renderToStaticMarkup(createElement(SharedAnalysisSummary,{market:'points',line:23.5,side:'under',sample:10,period:'Últimos 10',venue:'away',opponent:'BOS',context:'24 minutos mínimos · Sin compañero',onStart:()=>{}}));
 for(const label of ['Puntos','Menos de','23,5','10','Visitante','BOS','24 minutos mínimos','Conservar selección','Empezar mi análisis'])assert.ok(html.includes(label),label);
});
