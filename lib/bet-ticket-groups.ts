import type {BetTicketView} from './bet-tickets';

// Keep original indices: settlement actions address the ticket, not the visual group.
export function groupBetSelections(ticket:BetTicketView){
 const groups=new Map<string,{game:BetTicketView['legs'][number]['game'];selections:{leg:BetTicketView['legs'][number];progress:BetTicketView['progress'][number];index:number}[]}>();
 ticket.legs.forEach((leg,index)=>{
  let group=groups.get(leg.gameId);
  if(!group){group={game:leg.game,selections:[]};groups.set(leg.gameId,group);}
  group.selections.push({leg,progress:ticket.progress[index],index});
 });
 return [...groups.values()];
}
