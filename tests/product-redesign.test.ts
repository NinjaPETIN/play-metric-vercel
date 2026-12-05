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
test('navigation exposes all destinations with exactly one current page and comparison remains an action',()=>{
 const html=renderToStaticMarkup(createElement(ProductNavigation,{view:'calendar',onCompare:()=>{}}));
 assert.equal((html.match(/aria-current="page"/g)??[]).length,1);
 assert.match(html,/<a[^>]*aria-current="page"[^>]*href="\/\?view=calendar"/);
 for(const href of ['/?view=explore','/?view=markets','/?view=favorites','/comunidad'])assert.ok(html.includes('href="'+href+'"'));
 assert.match(html,/<button[^>]*class="product-compare"/);
});
