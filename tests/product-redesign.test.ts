import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import AnalysisInspector from '../components/analysis-inspector';
import ProductNavigation from '../components/product-navigation';
test('analysis inspector reflects the current line, direction, sample and venue rather than defaults',()=>{
 const html=renderToStaticMarkup(createElement(AnalysisInspector,{market:'rebounds',line:8.5,side:'under',last:20,venue:'away',count:17,onMarket:()=>{},onLine:()=>{},onSide:()=>{},onLast:()=>{},onVenue:()=>{},onFilters:()=>{}}));
 assert.match(html,/aria-label="Línea del inspector"[^>]*value="8.5"/);
 for(const value of ['rebounds','20','away'])assert.match(html,new RegExp('<option value="'+value+'" selected=""'));
 assert.match(html,/aria-pressed="true">Menos de/);assert.match(html,/17 partidos con datos/);
 assert.match(html,/Más filtros y compañero/);
});
test('navigation exposes every canonical workspace with exactly one current page',()=>{
 const html=renderToStaticMarkup(createElement(ProductNavigation,{view:'calendar'}));
 assert.equal((html.match(/aria-current="page"/g)??[]).length,1);
 assert.match(html,/<a[^>]*aria-current="page"[^>]*href="\/jornada"/);
 for(const href of ['/inicio','/explorar','/jornada','/libreta','/seguimiento','/comunidad'])assert.ok(html.includes('href="'+href+'"'));
 for(const href of ['/mesa','/comparador','/a-ciegas'])assert.equal(html.includes('href="'+href+'"'),false);
});
