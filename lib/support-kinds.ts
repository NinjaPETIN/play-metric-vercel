export const supportKinds={consulta:'Consulta general',acceso:'Acceso a mis datos',rectificacion:'Rectificar mis datos',supresion:'Eliminar cuenta o datos',arrepentimiento:'Arrepentimiento de una contratación',baja:'Baja de un servicio'} as const;
export type SupportKind=keyof typeof supportKinds;
