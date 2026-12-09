import {createHash,randomBytes} from 'node:crypto';
import {database} from './database-env';
import {consumeBudget} from './metrics-budget';

export const recoveryCookie='statlane-password-recovery';
export const recoveryLifetime=15*60;
const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const grantKey=(token:string)=>'sl:auth:recovery:'+digest(token);
export function authEmail(value:FormDataEntryValue|null){
 if(typeof value!=='string')return null;
 const email=value.trim().toLowerCase();
 return email.length<=254&&/^\S+@\S+\.\S+$/.test(email)?email:null;
}
export function newPasswordError(password:unknown,confirmation:unknown){
 if(typeof password!=='string'||Array.from(password).length<12)return 'Usá al menos 12 caracteres para tu nueva contraseña.';
 if(Buffer.byteLength(password,'utf8')>72)return 'La contraseña es demasiado larga. Elegí una frase más corta.';
 if(password!==confirmation)return 'Las contraseñas no coinciden.';
 return '';
}
export async function authRequestAllowed(email:string,operation:'password'|'recovery'|'signup',connection:string,now=Date.now()){
 // Only hashes enter the shared counters. Never store credentials or raw addresses.
 const limit=operation==='password'?12:4;
 if(!await consumeBudget('auth:connection:'+digest(connection+':'+Math.floor(now/86400000)),120,900000,now))return false;
 return consumeBudget('auth:'+operation+':'+digest(email),limit,900000,now);
}
export async function issueRecoveryGrant(userId:string,now=Date.now()){
 const token=randomBytes(32).toString('hex');
 await database.prepare("DELETE FROM provider_cache WHERE key LIKE 'sl:auth:recovery:%' AND expires_at<=?").bind(new Date(now).toISOString()).run();
 await database.prepare('INSERT INTO provider_cache(key,payload,expires_at) VALUES (?,?,?)').bind(grantKey(token),JSON.stringify({userId}),new Date(now+recoveryLifetime*1000).toISOString()).run();
 return token;
}
export async function recoveryGrantValid(token:string|undefined,userId:string,now=Date.now()){
 if(!token||! /^[a-f0-9]{64}$/.test(token))return false;
 return !!await database.prepare("SELECT key FROM provider_cache WHERE key=? AND json_extract(payload,'$.userId')=? AND expires_at>?").bind(grantKey(token),userId,new Date(now).toISOString()).first();
}
export async function claimRecoveryGrant(token:string|undefined,userId:string,now=Date.now()){
 if(!token||! /^[a-f0-9]{64}$/.test(token))return false;
 return !!await database.prepare("DELETE FROM provider_cache WHERE key=? AND json_extract(payload,'$.userId')=? AND expires_at>? RETURNING key").bind(grantKey(token),userId,new Date(now).toISOString()).first();
}

// Only use claims verified by the authentication provider. User metadata is not proof of a sign-in method.
export function oauthSignIn(claims:unknown){
 if(!claims||typeof claims!=='object'||!('amr' in claims)||!Array.isArray(claims.amr))return false;
 return claims.amr.some(entry=>entry&&typeof entry==='object'&&entry.method==='oauth');
}
