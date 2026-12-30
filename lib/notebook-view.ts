import {notebookDay,notebookMarkets,type NotebookPick} from './notebook';
export type NotebookViewState={tab:'today'|'saved'|'history';day:string;market:string;gameFilter:string;query:string;active:string;limit:number;drafts:Record<string,{line:string;side:'over'|'under'}>};
const realDay=(s:unknown):s is string=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export function parseNotebookView(value:unknown):NotebookViewState|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Partial<NotebookViewState>,drafts:NotebookViewState['drafts']={};
 for(const [id,d] of Object.entries(v.drafts??{}).slice(-20))if(/^\d{10}:\d{1,10}:(points|rebounds|assists|threes)$/.test(id)&&d&&typeof d.line==='string'&&d.line.length<8&&['over','under'].includes(d.side))drafts[id]=d;
 return {tab:['today','saved','history'].includes(v.tab??'')?v.tab!:'today',day:realDay(v.day)?v.day:'',market:['all',...notebookMarkets].includes(v.market??'')?v.market!:'all',gameFilter:/^\d{10}$/.test(v.gameFilter??'')?v.gameFilter!:'all',query:typeof v.query==='string'?v.query.slice(0,60):'',active:/^\d{10}:\d{1,10}:(points|rebounds|assists|threes)$/.test(v.active??'')?v.active!:'',limit:Math.min(49,Math.max(3,Number(v.limit)||3)),drafts};
}
export function notebookShare(pick:NotebookPick){return '/libreta?'+new URLSearchParams({player:pick.player.id,date:notebookDay(pick.game.startsAt),market:pick.market,line:String(pick.line),side:pick.side});}
export function notebookSharedContext(search:string):{player:string;date:string;market:string;line:string;side:'over'|'under'}|null{const p=new URLSearchParams(search),player=p.get('player'),date=p.get('date'),market=p.get('market'),line=Number(p.get('line')),side=p.get('side');return /^\d{1,10}$/.test(player??'')&&realDay(date)&&notebookMarkets.includes(market as typeof notebookMarkets[number])&&line>=.5&&line<=200&&Number.isInteger(line*2)&&(side==='over'||side==='under')?{player:player!,date,market:market!,line:String(line),side}:null;}
