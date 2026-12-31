# Mis apuestas

Acceso: Seguimiento → Mis apuestas (`/seguimiento?tab=apuestas`). Disponible al iniciar sesión. Conserva el diseño y los controles de tema de Statlane y no modifica la nieve.

Admite tickets simples y combinados de hasta 12 selecciones, hasta 50 tickets por cuenta. Se pueden cargar, editar, eliminar con confirmación y consultar en curso/finalizados/todos. Cada selección identifica un jugador, un encuentro NBA exacto, un mercado del partido completo, la dirección y la línea. Los partidos incluyen prórroga. No coloca apuestas ni gestiona dinero.

## Capturas

PNG, JPEG y WebP, hasta 8 MB y 24 megapíxeles. El navegador verifica tipo y firma, decodifica y redimensiona la captura antes de leerla con Tesseract.js. El worker, el motor WASM y el modelo inglés se sirven desde `/ocr`; `prebuild` y `predev` los copian de dependencias fijadas. No se envía la imagen ni el texto OCR al servidor; solo se guardan las selecciones confirmadas. Se puede pegar o corregir texto cuando la lectura no resulte suficiente. Las coincidencias ambiguas no se completan y los mercados parciales/especiales no se importan como apuestas de partido completo.

La importación vincula jugadores, mercados, líneas, equipos y fechas con el calendario. Cuando todas las selecciones tienen un único encuentro coherente, se guarda automáticamente sin completar formularios ni marcar confirmaciones. Si falta un dato, aparecen solo sus opciones pendientes. Las fechas y los cruces explícitos se priorizan; sin fecha se exige un único encuentro cercano (desde 6 horas antes hasta 36 horas después). Las selecciones sin identificar, los mercados incompatibles y los recuentos inconsistentes bloquean la importación automática para evitar guardar tickets parciales. El OCR puede equivocarse y no reconoce todos los formatos; se puede corregir el texto o usar la carga manual.

## Seguimiento

La pantalla comprueba novedades cada 20 segundos mientras está visible y al volver a la pestaña. Comparte caché y bloqueo de lectura con la infraestructura existente de marcadores. Las lecturas deben coincidir en encuentro, equipos, hora y nombre normalizado único del jugador dentro de su equipo; los identificadores ESPN y NBA no se consideran equivalentes.

Una línea de más de 24,5 requiere 25 puntos: 18 deja 7 pendientes. En líneas de menos de se muestra el margen. Alcanzar la línea durante el juego mantiene el ticket en curso; el resultado estadístico se determina al finalizar. Las líneas enteras iguales son reembolsos estadísticos. Un DNP queda por revisar; no se presupone la regla particular de una casa.

Las planillas faltantes permanecen pendientes. Los fallos conservan la lectura anterior con su hora y la identifican sin actualizar. Los encuentros reprogramados o cancelados se señalan para revisión. Para finales se admite la planilla conservada o el historial verificado del encuentro exacto. La liquidación manual queda etiquetada y puede volver al cálculo automático. Editar un ticket elimina sus confirmaciones manuales.

## Persistencia y límites

Datos privados en `provider_cache`, separados por usuario bajo `sl:bets:v1:` y `sl:bet-reading:v1:`. No requieren una nueva tabla. Las escrituras validan sesión, mismo origen, tamaño, campos, pertenencia del jugador al encuentro y versión del ticket. El alta es idempotente y la revisión evita sobrescrituras entre ventanas. Una lectura tardía no puede recrear un ticket eliminado ni sustituir otra revisión. Las imágenes y el texto OCR no se persisten. Las vistas y formularios se reinician al cambiar de cuenta.

El modelo publicado usa `4.0.0_best_int` (aproximadamente 3 MB). La política de las páginas autoriza workers del mismo origen. Solo los archivos estáticos OCR de una lista cerrada reciben una política propia que habilita la compilación WASM del motor en su worker; las páginas mantienen sus nonces y no habilitan eval de JavaScript.

## Selecciones por partido

Cada ticket agrupa las selecciones por el identificador exacto del encuentro y conserva los índices originales para editar o liquidar. Cada grupo muestra equipos, fecha y hora de Argentina, marcador y acceso a ese partido. Dos cruces entre los mismos equipos en fechas diferentes no se mezclan.

Durante el juego, «Faltan N» destaca lo pendiente de una selección de más de; «Margen N» muestra cuántas unidades adicionales admite una de menos de. Las líneas de menos de no utilizan una barra que parezca animar a superar el límite. Una lectura desactualizada conserva el registro anterior y su estado «Sin actualizar», sin mostrar una cifra pendiente como vigente. Los resultados finales y manuales mantienen sus etiquetas.
