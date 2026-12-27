import test from 'node:test';
import assert from 'node:assert/strict';
import {browserDefaults,parsePlayerBrowser,playerBrowserPath,playerBrowserRows} from '../lib/player-browser';
import type {Player} from '../lib/data';
import type {CatalogStat} from '../lib/catalog-summary';
const stat=(patch:Partial<CatalogStat>={}):CatalogStat=>({n:10,average:20,rate:.7,hits:7,pushes:0,line:19.5,minutesAverage:30,recent:[18,20,22],...patch});
const player=(id:string,name:string,patch:Partial<CatalogStat>={},team='LAL'):Player=>({id,name,team,currentTeam:team,position:'G',color:'#000',base:[0,0,0,0],lines:{} as Player['lines'],games:[],catalogStats:{points:stat(patch)}});
const watch={players:[],teams:[]};

test('the dedicated comparator keeps its own filtered destination',()=>{
 const options={...browserDefaults('comparison'),query:'Curry',team:'GSW',last:20};
 const path=playerBrowserPath('comparison',options);
 assert.equal(path.startsWith('/comparador?'),true);
 assert.deepEqual(parsePlayerBrowser(new URL('https://statlane.test'+path).searchParams,'comparison'),options);
});
test('player browser URLs retain research controls across navigation without introducing private records',()=>{
 const options={...browserDefaults('radar'),market:'pra' as const,last:30,team:'LAL',query:'Doncic',sort:'rate' as const,minGames:12,minMinutes:25,following:true};
 const path=playerBrowserPath('radar',options);assert.ok(path.startsWith('/radar?'));assert.deepEqual(parsePlayerBrowser(new URL(path,'https://example.test').searchParams,'radar'),options);assert.equal(playerBrowserPath('radar',browserDefaults('radar')),'/radar');assert.equal(playerBrowserPath('catalog',browserDefaults('catalog')),'/explorar');assert.doesNotMatch(path,/games|email|account/);
});
test('query validation bounds sample sizes and rejects invalid teams and market names',()=>{
 const bad=parsePlayerBrowser(new URLSearchParams('stat=__proto__&last=18&team=ZZZ&min=-3&minutes=999&sort=evil&following=yes'),'radar');assert.equal(bad.market,'points');assert.equal(bad.last,10);assert.equal(bad.team,'all');assert.equal(bad.minGames,1);assert.equal(bad.minMinutes,60);assert.equal(bad.sort,'average');assert.equal(bad.following,false);
 assert.equal(parsePlayerBrowser(new URLSearchParams('last=5&min=80'),'radar').minGames,5);assert.equal(parsePlayerBrowser(new URLSearchParams('last=0&min=80'),'radar').minGames,80);assert.equal(parsePlayerBrowser(new URLSearchParams('q='+'a'.repeat(100)),'catalog').query.length,80);
});
test('player search uses accents and current teams; following uses canonical keys',()=>{
 const a={...player('1','Luka Dončić'),team:'DAL',currentTeam:'LAL'},b=player('2','Other Player');
 assert.deepEqual(playerBrowserRows([a,b],{...browserDefaults('radar'),query:'doncic',team:'LAL'},watch).map(r=>r.player.id),['1']);
 assert.equal(playerBrowserRows([a],{...browserDefaults('radar'),team:'DAL'},watch).length,0);
 const followed={...browserDefaults('radar'),following:true};assert.equal(playerBrowserRows([a],followed,{players:['1'],teams:[]}).length,0);assert.equal(playerBrowserRows([a],followed,{players:['nba:1'],teams:[]}).length,1);assert.equal(playerBrowserRows([a],followed,{players:[],teams:['LAL']}).length,1);
});
test('minimum samples and average-minute filters never turn missing values into zero',()=>{
 const list=[player('1','Small',{n:4}),player('2','Unknown minutes',{minutesAverage:null}),player('3','Zero',{average:0,rate:0,hits:0})];
 assert.deepEqual(playerBrowserRows(list,browserDefaults('radar'),watch).map(r=>r.player.id),['2','3']);assert.deepEqual(playerBrowserRows(list,{...browserDefaults('radar'),minMinutes:20},watch).map(r=>r.player.id),['3']);
});
test('zero hit rates sort above unavailable rates, and zero minute changes above missing comparisons',()=>{
 const comparison={recentN:10,previousN:10,averageDelta:0,minutesDelta:0,recentMinutes:30,previousMinutes:30,from:null,through:null};
 const list=[player('1','Unknown',{rate:null,comparison:null}),player('2','Zero',{rate:0,comparison}),player('3','Falling',{rate:.9,comparison:{...comparison,minutesDelta:-8}})];
 assert.deepEqual(playerBrowserRows(list,{...browserDefaults('radar'),sort:'rate'},watch).map(r=>r.player.id),['3','2','1']);assert.deepEqual(playerBrowserRows(list,{...browserDefaults('radar'),sort:'minutes'},watch).map(r=>r.player.id),['3','2','1']);assert.deepEqual(list.map(p=>p.id),['1','2','3']);assert.ok(list.every(p=>p.games.length===0));
});
