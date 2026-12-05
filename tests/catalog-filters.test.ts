import test from 'node:test';
import assert from 'node:assert/strict';
import {activeCatalogFilters,clearCatalogFilter,defaultCatalogFilters,type CatalogFilters} from '../lib/catalog-filters';
test('catalog chips describe every non-default selection, including zero meaning a full season',()=>{
 assert.deepEqual(activeCatalogFilters(defaultCatalogFilters),[]);
 const filters:CatalogFilters={team:'BOS',venue:'away',opponent:'NYK',minMinutes:24,minGames:5,minRate:60,minLine:3.5,maxLine:30.5,market:'rebounds',windowSize:0,side:'under',sort:'average'};
 const chips=activeCatalogFilters(filters,'  Luka  ');
 assert.equal(chips.length,12);assert.equal(new Set(chips.map(c=>c.key)).size,12);
 assert.ok(chips.some(c=>c.key==='windowSize'&&c.label==='Temporada completa'));
 assert.ok(chips.some(c=>c.key==='query'&&c.label==='Búsqueda: Luka'));
 assert.ok(chips.some(c=>c.key==='market'&&c.label==='Rebotes'));
 assert.ok(chips.some(c=>c.key==='lineRange'&&c.label==='Línea: 3,5–30,5'));
});
test('removing one chip resets only its condition and clearing a line range resets both bounds without mutation',()=>{
 const source={...defaultCatalogFilters,team:'BOS',venue:'home',minLine:10.5,maxLine:28.5,windowSize:5} as CatalogFilters;
 const venue=clearCatalogFilter(source,'venue');assert.equal(venue.venue,'all');assert.equal(venue.team,'BOS');assert.equal(venue.windowSize,5);assert.equal(venue.minLine,10.5);
 const range=clearCatalogFilter(source,'lineRange');assert.equal(range.minLine,0);assert.equal(range.maxLine,200);assert.equal(range.venue,'home');assert.equal(source.maxLine,28.5);
 const period=clearCatalogFilter(source,'windowSize');assert.equal(period.windowSize,10);assert.equal(period.team,'BOS');assert.equal(period.minLine,10.5);
});
