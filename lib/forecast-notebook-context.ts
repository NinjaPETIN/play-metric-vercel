export function forecastNotebookContext(search:string){
 const q=new URLSearchParams(search),date=q.get('date')??'',game=q.get('game')??'',player=q.get('player')??'',stat=q.get('stat')??q.get('market')??'',season=Number(q.get('season')),to=q.get('to')??'',opponent=q.get('contextRival')??'';
 const realDay=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 if(q.get('origin')!=='previa'||!realDay(date)||!/^\d{10}$|^espn-\d{1,12}$/.test(game)||!/^\d{1,10}$/.test(player)||!['points','rebounds','assists','fieldGoalsAttempted','threeAttempts'].includes(stat)||!Number.isInteger(season)||season<2000||season>2100||!realDay(to)||to>date)return null;
 const market=['points','rebounds','assists'].includes(stat)?stat:'all',name=(q.get('name')??'').slice(0,100),params=new URLSearchParams({contextGame:game,players:player,stat,last:'10',season:String(season),competition:['preseason','playoffs'].includes(q.get('competition')??'')?q.get('competition')!:'regular',to,...(/^[A-Z]{3}$/.test(opponent)?{contextRival:opponent}:{})});
 return {date,game,player,market,name,stat,analysis:'/mesa?'+params};
}
