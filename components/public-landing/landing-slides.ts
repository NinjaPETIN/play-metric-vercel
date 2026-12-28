// Visual metadata only. Statistics come from the existing public NBA catalog.
export const landingSlides = [
 {id:'shai',playerId:'1628983',name:'Shai Gilgeous-Alexander',short:'Shai',word:'GILGEOUS',color:'#ef895d',heading:['El juego cambia.','Tu mirada también.']},
 {id:'luka',playerId:'1629029',name:'Luka Dončić',short:'Luka',word:'DONČIĆ',color:'#c497eb',heading:['Más allá','del promedio.']},
 {id:'jokic',playerId:'203999',name:'Nikola Jokić',short:'Jokić',word:'JOKIĆ',color:'#d7aa55',heading:['Cada número,','otra perspectiva.']},
 {id:'curry',playerId:'201939',name:'Stephen Curry',short:'Curry',word:'CURRY',color:'#69a6f2',heading:['Encontrá','tu próxima lectura.']},
] as const;
export type LandingSlide = typeof landingSlides[number];
export const landingRotationMs = 8000;
