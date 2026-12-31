const token=process.env.PLAY_METRIC_SERVICE_TOKEN,base=process.env.PLAY_METRIC_URL;
if(!base||!token||token.length<32)throw Error('Falta configurar el servicio de registro.');
const response=await fetch(new URL('/api/libreta/registrar',base),{method:'POST',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(90000)});
if(!response.ok)throw Error('Registro prospectivo no disponible: HTTP '+response.status);
const result=await response.json();
console.log(JSON.stringify(result));
if(result.blocked)throw Error('Registro omitido: actualización de datos sin verificar.');

if(result.capacity>0)throw Error('Registro prospectivo al límite de capacidad; se requiere revisión.');

if(result.previews?.failed>0)throw Error('Falló el registro de una o más previas de partidos.');
