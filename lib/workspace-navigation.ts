export const primaryWorkspaces=[
 {href:'/inicio',label:'Inicio',icon:'home'},
 {href:'/explorar',label:'Jugadores',icon:'players'},
 {href:'/jornada',label:'Partidos',icon:'calendar'},
 {href:'/libreta',label:'La libreta',icon:'notebook'},
 {href:'/seguimiento',label:'Seguimiento',icon:'following'},
 {href:'/comunidad',label:'Comunidad',icon:'community'},
] as const;
export function workspaceSection(path:string){
 const pathname=path.split(/[?#]/)[0];
 if(pathname==='/a-ciegas'||pathname.startsWith('/seguimiento'))return '/seguimiento';
 if(pathname.startsWith('/comunidad')||pathname==='/perfil')return '/comunidad';
 if(pathname==='/libreta')return '/libreta';
 if(pathname==='/jornada'||pathname.startsWith('/partidos'))return '/jornada';
 if(['/explorar','/mesa','/comparador'].includes(pathname)||pathname.startsWith('/jugadores')||pathname.startsWith('/equipos'))return '/explorar';
 return '/inicio';
}
