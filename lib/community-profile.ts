export const profileSpecialties={points:'Puntos',rebounds:'Rebotes',assists:'Asistencias',threes:'Triples',minutes:'Minutos',matchups:'Análisis de cruces'} as const;
export type ProfileSpecialty=keyof typeof profileSpecialties;
export type ProfileSection='posts'|'analysis'|'activity';
