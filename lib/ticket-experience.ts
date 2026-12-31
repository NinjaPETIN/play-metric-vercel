import {betTicketStatus,type BetLegInput,type BetTicketView} from './bet-tickets';
export function ticketFingerprint(legs:BetLegInput[]){return legs.map(l=>[l.gameId,l.playerId,l.market,l.side,l.line].join(':')).sort().join('|');}
export function ticketOverview(tickets:BetTicketView[]){
 const active=tickets.filter(t=>betTicketStatus(t.progress)==='active');
 return {active:active.length,pending:active.reduce((n,t)=>n+t.progress.filter(p=>!['won','lost','void','push','reached'].includes(p.state)).length,0),games:new Set(active.flatMap(t=>t.legs.filter((_,i)=>!['won','lost','void','push'].includes(t.progress[i].state)).map(l=>l.gameId))).size,closed:tickets.length-active.length};
}
export function orderTickets(tickets:BetTicketView[]){const priority=(t:BetTicketView)=>betTicketStatus(t.progress)!=='active'?2:t.progress.some(p=>!p.stale&&['live','reached','exceeded'].includes(p.state))?0:1;return [...tickets].sort((a,b)=>priority(a)-priority(b)||b.savedAt.localeCompare(a.savedAt));}
