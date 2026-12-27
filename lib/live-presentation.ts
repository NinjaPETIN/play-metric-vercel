import type {LiveGame} from './live-scores';
/** Never label a stale, interrupted feed as live. Final results remain final. */
export function livePresentation(game:LiveGame,{fresh,failed=false}:{fresh:boolean;failed?:boolean}){
 if(game.state==='final')return {label:'Final',tone:'final'} as const;
 if(game.state==='canceled')return {label:'Cancelado',tone:'muted'} as const;
 if(game.state==='postponed')return {label:'Postergado',tone:'muted'} as const;
 if(game.state==='delayed')return {label:'Demorado',tone:'muted'} as const;
 if(!fresh)return {label:failed?'Reconectando':'Sin actualizar',tone:'stale'} as const;
 if(game.state==='scheduled')return {label:'Próximo',tone:'scheduled'} as const;
 if(/entretiempo|halftime/i.test(game.detail))return {label:'Entretiempo',tone:'break'} as const;
 return {label:'En vivo',tone:'live'} as const;
}
