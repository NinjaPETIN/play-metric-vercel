// Demonstration samples, never presented as current player statistics or market prices.
export const landingSlides = [
 {id:'shai',playerId:'1628983',name:'Shai Gilgeous-Alexander',heading:['Cada partido.','Otra lectura.'],line:31.5,results:[34,28,32,40,36,29,33,37,27,35]},
 {id:'luka',playerId:'1629029',name:'Luka Dončić',heading:['Más allá','del promedio.'],line:29.5,results:[32,25,36,27,34,31,22,28,35,33]},
 {id:'jokic',playerId:'203999',name:'Nikola Jokić',heading:['Los números cambian.','El contexto importa.'],line:24.5,results:[27,29,22,31,26,28,23,34,30,25]},
 {id:'curry',playerId:'201939',name:'Stephen Curry',heading:['Tu próxima pregunta','empieza acá.'],line:25.5,results:[28,31,22,29,33,24,27,26,21,30]},
] as const;
export type LandingSlide = typeof landingSlides[number];
export const landingRotationMs = 8000;
