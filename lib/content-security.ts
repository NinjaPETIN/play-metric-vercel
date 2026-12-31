import {newsImageHosts} from './news';
export function contentSecurityPolicy(nonce:string,development=false){
 if(!/^[A-Za-z0-9+/=_-]+$/.test(nonce))throw Error('Nonce no válido');
 return [`default-src 'self'`,`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development?" 'unsafe-eval'":''}`,`style-src 'self' 'unsafe-inline'`,`img-src 'self' data: blob: ${newsImageHosts.map(host=>'https://'+host).join(' ')}`,`font-src 'self'`,`worker-src 'self'`,`connect-src 'self'${development?' ws: wss:':''}`,`frame-src 'none'`,`frame-ancestors 'none'`,`object-src 'none'`,`base-uri 'self'`,`form-action 'self'`,...(!development?['upgrade-insecure-requests']:[])].join('; ');
}
export function ticketOcrAsset(path:string,method:string){return ['GET','HEAD'].includes(method)&&/^\/ocr\/(?:worker\.min\.js|eng\.traineddata\.gz|tesseract-core-(?:(?:relaxedsimd|simd)-)?lstm\.wasm(?:\.js)?|(?:TESSERACT|CORE)-LICENSE\.txt)$/.test(path);}
/** Only the same-origin, static OCR worker may compile its pinned WASM engine. */
export function ticketOcrPolicy(){return "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; img-src 'self' data: blob:; worker-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'";}
