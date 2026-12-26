import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {registerHooks} from 'node:module';
import CatalogScopeSummary from '../components/catalog-scope-summary';
import {defaultCatalogFilters} from '../lib/catalog-filters';
import {defaultCatalogOptions} from '../lib/catalog-summary';
import type {CatalogRow} from '../lib/catalog-workspace';
import type {Player} from '../lib/data';
// Node renders semantics here; the browser suite measures the real CSS module.
registerHooks({load(url,context,nextLoad){return url.endsWith('.module.css')?{format:'module',source:'export default {compact:"portrait-test"}',shortCircuit:true}:nextLoad(url,context);}});
const {default:CatalogTable}=await import('../components/catalog-table');
test('the results table exposes actual units, line, valid sample and sortable headers without turning missing rates into zero',()=>{
 const rows=[{p:{id:'1',name:'Cero',team:'BOS',games:[]} as unknown as Player,m:'points',a:{average:0,n:5,line:0,rate:0,hits:0,pushes:1,recent:[0,0,0,0,0]}},{p:{id:'2',name:'Sin dato',team:'NYK',games:[]} as unknown as Player,m:'points',a:{average:null,n:0,line:null,rate:null,hits:null,pushes:null,recent:[]}}] as CatalogRow[];
 const html=renderToStaticMarkup(createElement(CatalogTable,{rows,limit:50,options:defaultCatalogOptions,competition:'regular',sort:'average',reduced:false,chosen:['1','3','4'],onToggle:()=>{},onOpen:()=>{},favorite:()=>null}));
 for(const text of ['Resultados con los mismos filtros','Puntos','Cumplimiento','aria-sort="descending"','0/5 PJ','Comparar Cero','Comparar Sin dato'])assert.ok(html.includes(text),text);assert.ok(html.includes('disabled=""'));assert.ok(html.includes('>—<'));
});
test('catalog shows removable active filters without repeating the default scope',()=>{const html=renderToStaticMarkup(createElement(CatalogScopeSummary,{filters:{...defaultCatalogFilters,venue:'away',opponent:'BOS',minMinutes:20},onRemove:()=>{}}));for(const text of ['Visitante','Quitar condición: Rival: BOS','Quitar condición: Minutos ≥ 20'])assert.ok(html.includes(text),text);assert.ok(!html.includes('Hasta 10 partidos'));assert.equal(renderToStaticMarkup(createElement(CatalogScopeSummary,{filters:defaultCatalogFilters})), '');});
