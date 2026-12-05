'use client';
import {useId} from 'react';
import {CircleHelp,X} from 'lucide-react';
const explanations={
 rate:{title:'Frecuencia histórica',body:'Es la cantidad de partidos que cumplen la línea dividida por los partidos con datos de la muestra. Por ejemplo: 7 de 10 = 70 %. Los empates no cuentan como cumplimiento. Cambia si ajustás la línea, la dirección o los filtros; no predice el próximo resultado.'},
 sample:{title:'Qué incluye la muestra',body:'Solo incluye partidos jugados, con minutos y un dato publicado para esta estadística. Se aplican los filtros antes de elegir los últimos encuentros. Un dato ausente no cuenta como cero. Revisá «Cómo se forma esta muestra» para ver los descartes.'},
 line:{title:'Qué significa la línea',body:'«Más de 20,5» cumple con 21 o más; «menos de 20,5», con 20 o menos. Si el resultado iguala una línea entera, es un empate. La etiqueta indica si la línea es de mercado, personalizada o una referencia de análisis.'},
 comparison:{title:'Comparar muestras',body:'Todos los jugadores usan la misma estadística, línea y dirección. Aun así pueden tener fechas y cantidades de partidos distintas. El período común conserva solo las fechas compartidas; igualar cantidad toma los N partidos válidos más recientes de cada jugador. Ninguna opción inventa registros faltantes.'}
};
export default function MetricHelp({kind}:{kind:keyof typeof explanations}){const id=useId(),item=explanations[kind];return <span className="metric-help"><button type="button" className="metric-help-trigger" popoverTarget={id} aria-label={'Ayuda: '+item.title}><CircleHelp size={15}/></button><span id={id} popover="auto" className="metric-help-popover" role="note"><strong>{item.title}</strong><button type="button" className="icon" popoverTarget={id} popoverTargetAction="hide" aria-label="Cerrar explicación"><X size={18}/></button><span>{item.body}</span></span></span>;}
