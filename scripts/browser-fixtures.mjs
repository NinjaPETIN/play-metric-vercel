import {markets} from '../lib/analytics.ts';
import {summarizeCatalogPlayer,defaultCatalogOptions} from '../lib/catalog-summary.ts';
const now=Date.now(),at=new Date(now).toISOString();
export const player={id:'2544',name:'LeBron James',team:'LAL',currentTeam:'LAL',position:'SF',profile:null,color:'#bda6ff',base:[0,0,0,0],lines:Object.fromEntries(Object.keys(markets).map(m=>[m,m==='points'?19.5:5.5])),games:Array.from({length:20},(_,i)=>({gameId:'002260'+String(i+101).padStart(4,'0'),date:new Date(now-(i+1)*86400000).toISOString().slice(0,10),team:'LAL',opponent:i%2?'BOS':'NYK',home:i%2===0,played:true,minutes:28+i%7,points:15+i%14,rebounds:5+i%4,assists:3+i%5,threes:i%4}))};
export const dataset={mode:'historical',source:'QA synthetic data',season:2026,seasons:[2026],competition:'regular',fetchedAt:at,lastGameDate:player.games[0].date,teamGames:[],players:[player],supportedMarkets:Object.keys(markets)};
export const game={id:'401900001',nbaId:'0022600001',startsAt:new Date(now-1800000).toISOString(),away:'LAL',home:'BOS',awayName:'Los Angeles Lakers',homeName:'Boston Celtics',awayScore:36,homeScore:24,period:4,clock:'0.0',state:'final',detail:'Final'};
const person=(id,name,points)=>({id,name,starter:true,onCourt:null,didNotPlay:false,minutes:'30',points,rebounds:5,assists:3,steals:1,blocks:0,turnovers:2,fouls:2,fieldGoals:'6-12',threes:'2-5',freeThrows:'0-0',plusMinus:0});
let away=0,home=0;
const plays=Array.from({length:48},(_,i)=>{const awayTeam=i%2===0,made=i%4<2;if(made){if(awayTeam)away+=3;else home+=2;}return {id:'qa-play-'+i,text:(awayTeam?'LeBron James':'Jayson Tatum')+(made?' makes ':' misses ')+(awayTeam?'three point jumper':'jump shot'),period:Math.floor(i/12)+1,clock:(11-i%12)+':00',awayScore:away,homeScore:home,team:awayTeam?'LAL':'BOS',athleteId:awayTeam?'1':'2',pointsAdded:made?(awayTeam?3:2):0,shot:{value:awayTeam?3:2,made},shotLocation:{x:25,y:awayTeam?24:12}};});
plays.push({id:'qa-final',text:'End of Game',period:4,clock:'0.0',awayScore:36,homeScore:24,team:null,athleteId:null,pointsAdded:0,shot:null,shotLocation:null});
export const box={game,teams:[{code:'LAL',name:'Los Angeles Lakers',score:36,players:[person('1','LeBron James',36)]},{code:'BOS',name:'Boston Celtics',score:24,players:[person('2','Jayson Tatum',24)]}],context:{periods:[{team:'LAL',scores:[9,9,9,9]},{team:'BOS',scores:[6,6,6,6]}],plays}};
export const calendar={source:'nba_api',season:2026,fetchedAt:at,games:[{id:game.nbaId,date:new Date(game.startsAt).toLocaleDateString('en-CA',{timeZone:'America/New_York'}),startsAt:game.startsAt,away:'LAL',home:'BOS',awayId:1610612747,homeId:1610612738,awayName:game.awayName,homeName:game.homeName,status:3,statusText:'Final',awayScore:36,homeScore:24,competition:'regular'}]};
export async function mockBrowserData(page){
 await page.route('**/_next/image?**',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#40345e"/></svg>'}));
 await page.route('**/api/**',async route=>{const url=new URL(route.request().url()),path=url.pathname,json=(body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  if(path.startsWith('/api/nba/team-logo/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="28" fill="#587b69"/></svg>'});
  if(path==='/api/nba/injuries')return json({fetchedAt:at,players:[{playerId:'2544',name:'LeBron James',team:'LAL',status:'Fuera',reason:'Tobillo · izquierdo',reportedAt:at,returnDate:new Date(now+3*86400000).toISOString().slice(0,10),note:'QA synthetic report'}]});
  if(path.startsWith('/api/nba/headshot/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="260" height="190"><circle cx="130" cy="95" r="70" fill="#40345e"/></svg>'});
  if(path==='/api/nba/live')return json({provider:'ESPN',status:'ready',fetchedAt:new Date().toISOString(),checkedAt:new Date().toISOString(),games:[game]});
  if(path==='/api/nba/live/'+game.nbaId)return json({provider:'ESPN',status:'ready',fetchedAt:new Date().toISOString(),data:box});
  if(path==='/api/nba/calendar')return json(calendar);
  if(path==='/api/favorites')return json({favorites:[]});
  if(path==='/api/account/usage')return json({plan:'free',used:0,limit:10,remaining:10});
  if(path.startsWith('/api/v1/players')){if(path.endsWith('/profile'))return json({error:'QA profile not available'},404);const options={...defaultCatalogOptions,market:url.searchParams.get('stat')??'all',last:Number(url.searchParams.get('last')??10),venue:url.searchParams.get('venue')??'all',opponent:url.searchParams.get('opponent')??'all',minutes:Number(url.searchParams.get('minutes')??0),side:url.searchParams.get('side')??'over'};return json({...dataset,players:[{...player,catalogStats:summarizeCatalogPlayer(player,options)}],pagination:{page:1,pages:1,total:1,limit:100}});}
  if(path.startsWith('/api/account/')||path.startsWith('/api/community'))return json({error:'QA requires authentication'},401);
  return json({error:'QA service unavailable'},503);
 });
}
