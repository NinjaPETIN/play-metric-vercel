import type {Calendar} from '../../lib/nba-snapshot';
import type {Player} from '../../lib/data';
import type {ForecastMatch} from '../../lib/match-forecast';
// Deterministic basketball data for tests; never imported by application code.
export function forecastFixture(){
 const teams=['LAL','BOS','NYK','CHI','UTA','MIA','PHX','DEN'],games:ForecastMatch[]=[],players:Player[]=teams.flatMap((team,i)=>Array.from({length:5},(_,j)=>({id:String(2000+i*10+j),name:team+' Player '+j,team,currentTeam:team,position:'G',color:'#123456',base:[20,5,5,2] as [number,number,number,number],lines:{} as Player['lines'],games:[]}))),base=Date.parse('2026-09-01');
 for(let day=0;day<100;day++)for(let i=0;i<4;i++){const home=teams[(2*i+day)%8],away=teams[(2*i+1+day)%8],date=new Date(base+day*86400000).toISOString().slice(0,10),g:ForecastMatch={id:'00226'+String(day*4+i).padStart(5,'0'),date,startsAt:date+'T23:00:00Z',home,away,homeName:home,awayName:away,homeId:1,awayId:2,status:3,statusText:'Final',homeScore:100+(day*7+i*11)%31,awayScore:95+(day*13+i*5)%35,competition:'regular'};games.push(g);for(const p of players.filter(p=>p.team===home||p.team===away))p.games.push({gameId:g.id,date,team:p.team,home:p.team===home,opponent:p.team===home?away:home,played:true,minutes:30,points:(p.team===home?g.homeScore!:g.awayScore!)/5,rebounds:4+day%8,assists:3+day%6,threes:day%5,fieldGoalsAttempted:12+day%10,threeAttempts:3+day%6});}
 const match:ForecastMatch={...games.at(-1)!,id:'0022699999',date:'2026-12-30',startsAt:'2026-12-30T23:00:00Z',away:'LAL',home:'BOS',status:1,statusText:'Próximo',awayScore:null,homeScore:null};
 // Keep last appearances recent enough for the upcoming fixture.
 const shift=20*86400000;for(const g of games){g.date=new Date(Date.parse(g.date)+shift).toISOString().slice(0,10);g.startsAt=g.date+'T23:00:00Z';}for(const p of players)for(const g of p.games)g.date=new Date(Date.parse(g.date)+shift).toISOString().slice(0,10);
 const calendar={season:2026,source:'nba_api',fetchedAt:'2026-12-30T20:00:00Z',games:[...games,match]} as Calendar;
 return {calendar,players,match,now:Date.parse('2026-12-30T20:00:00Z')};
}
