import {ZodError} from 'zod';
import {getChatGPTUser} from '../app/chatgpt-auth';
import {isAccountAdmin} from './account-plan';
import {AffiliateError} from './affiliate-types';
export const affiliateReply=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export function affiliateFailure(error:unknown){const status=error instanceof ZodError?400:error instanceof AffiliateError?error.status:(error as {status?:number}).status??503;return affiliateReply({error:status===503?'No pudimos completar la operación. Intentá nuevamente.':error instanceof Error&&error.name!=='ZodError'?error.message:'Revisá los datos del formulario.'},status===503||error instanceof AffiliateError||status===401||status===403||status===429?status:400);}
export async function affiliateUser(admin=false){const user=await getChatGPTUser();if(!user)throw new AffiliateError(401,'Iniciá sesión para continuar.');if(admin&&!isAccountAdmin(user.userId))throw new AffiliateError(403,'Acceso reservado al administrador.');return user;}
