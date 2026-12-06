import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import CatalogGameTooltip from '../components/catalog-game-tooltip';
import type {Game} from '../lib/analytics';
const props={id:'match-tooltip',label:'Puntos',stat:31 as number|null,line:31.5 as number|null,side:'over',reduced:false,loading:false,error:'',result:null as string|null,position:50};
const game={date:'2026-11-28',gameId:'0022600123',team:'OKC',opponent:'BOS',home:false,minutes:34.5,played:true,points:31} as Game;
test('bar tooltip identifies the actual dated matchup, venue, minutes and strict line outcome',()=>{
 const html=renderToStaticMarkup(createElement(CatalogGameTooltip,{...props,game,result:'OKC 100 - 105 BOS'}));
 for(const text of ['role="tooltip"','dateTime="2026-11-28"','2026','Oklahoma City Thunder vs. Boston Celtics','Visitante','34,5 min','No cumple la línea','más de 31,5','OKC 100 - 105 BOS'])assert.ok(html.includes(text),text);
 assert.ok(renderToStaticMarkup(createElement(CatalogGameTooltip,{...props,game,side:'under'})).includes('Cumple la línea'));
});
test('tooltip keeps zero and ties distinct and does not invent an unknown matchup or final score',()=>{
 const tie=renderToStaticMarkup(createElement(CatalogGameTooltip,{...props,game,stat:0,line:0}));assert.ok(tie.includes('0 puntos'));assert.ok(tie.includes('Empate'));assert.ok(!tie.includes('Resultado:'));
 const loading=renderToStaticMarkup(createElement(CatalogGameTooltip,{...props,loading:true}));assert.ok(loading.includes('Cargando partido y fecha'));assert.ok(!loading.includes('dateTime='));assert.ok(!loading.includes('Boston'));
 const missing=renderToStaticMarkup(createElement(CatalogGameTooltip,{...props,stat:null,game}));assert.ok(missing.includes('Sin dato publicado'));assert.ok(!missing.includes('Cumple la línea'));
 const reduced=renderToStaticMarkup(createElement(CatalogGameTooltip,{...props,game,reduced:true}));assert.ok(!reduced.includes('Línea:'));assert.ok(!reduced.includes('cumple la línea'));
});
