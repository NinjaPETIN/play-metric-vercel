export function newPasswordError(password:unknown,confirmation:unknown){
 if(typeof password!=='string'||Array.from(password).length<12)return 'Usá al menos 12 caracteres para tu nueva contraseña.';
 if(new TextEncoder().encode(password).byteLength>72)return 'La contraseña es demasiado larga. Elegí una frase más corta.';
 if(password!==confirmation)return 'Las contraseñas no coinciden.';
 return '';
}
