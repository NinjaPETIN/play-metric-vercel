# Partidos comparables y replay de lecturas

## Acceso

- Ficha del jugador → Comparables: antecedentes y simulador por minutos. La comparación conserva el conjunto filtrado de la ficha; ordena primero por distancia de minutos y luego por fecha. La referencia temporal excluye partidos de la misma fecha o posteriores. Si se abrió un encuentro histórico conocido, usa su fecha como límite.
- La libreta → Guardadas / Historial → Replay y condiciones: lectura original fija, comprobaciones registradas y resultado final frente a la proyección original.
- Dentro del replay → Compartir lectura en Comunidad: formulario con confirmación explícita. No publica nada hasta enviar el comentario.
- Campana → Configurar avisos → Condiciones de mis lecturas: avisos internos mientras la web está abierta.

## Comparables y simulación

`lib/comparable-lab.ts` filtra participación, dato finito, minutos, fecha, localía y rival; elimina duplicados por encuentro. La separación se obtiene solo cuando el encuentro y el equipo histórico están vinculados al calendario de resultados. Se describe como días desde el partido anterior registrado; la cobertura ausente no se interpreta como descanso.

El escenario escala producción por minuto ponderada por los minutos totales de la muestra comparable. Requiere cinco encuentros con al menos ocho minutos y dato disponible. El intervalo es el cuartil central de antecedentes escalados, no un intervalo predictivo calibrado ni una probabilidad. No ajusta cambios de rol. No reemplaza ni modifica la proyección original de La libreta.

## Replay privado

`/api/account/readings?key=…` valida sesión y pertenencia a La libreta antes de cargar datos. El POST solo admite clave, revisión y condiciones; no acepta proyecciones ni resultados del cliente. Las condiciones se bloquean al horario original o al comienzo confirmado, y sus cambios quedan fechados. Los guardados originales continúan siendo inmutables.

`provider_cache` conserva `sl:reading-journal:v1:usuario:selección`. Las escrituras verifican revisión y existencia de la selección. Eliminarla también elimina el journal y una lectura tardía no lo recrea. Las observaciones se registran cuando se consulta La libreta, desde la actividad mientras la web está visible o al abrir/actualizar el replay; no es una grabación en segundo plano cuando el sitio está cerrado. No se reconstruyen momentos anteriores ni huecos del historial.

Cada punto distingue fecha de observación, fecha de fuente, fase, verificación, valor, minutos, intentos y disponibilidad conocida. La coincidencia en vivo exige encuentro, equipos, horario y nombre único dentro del equipo histórico. No equipara identificadores NBA y ESPN. Ausencia, DNP, datos parciales, reloj antiguo o marcador final incoherente no se convierten en cero. Los estados sin participación se identifican separadamente.

Se guardan hasta 120 puntos; al compactar se conserva el primero, una selección distribuida de los anteriores y los últimos 60. La interfaz identifica la vista resumida. Se conservan los últimos 40 cambios de condiciones. La actualización general lee en una sola consulta las reglas y el último punto de todas las selecciones, y solo carga/escribe journals completos cuando cambian los datos.

## Comunidad

`social_readings` adjunta una copia original a una publicación con unicidad por autor y selección. La publicación y el adjunto se escriben en una transacción. Solo se puede adjuntar una selección propia guardada antes de su horario de inicio, con fuente anterior al guardado. Editar el comentario no cambia la lectura. El formulario informa qué se publica; reglas privadas, tickets y datos de cuenta quedan fuera del adjunto.

El resultado y el historial requieren sesión y pasan por las mismas comprobaciones de visibilidad, bloqueos y eliminación que las publicaciones. El historial muestra las lecturas adjuntas de las últimas 30 publicaciones visibles de análisis. No representa un archivo de publicaciones retiradas. La comparación de precisión exige publicación anterior al horario original y al inicio confirmado; sin horario verificable no se da por previa. Los errores se separan por estadística para no mezclar puntos con rebotes o asistencias. No se calcula rentabilidad.

## Verificación

- `npm run check`, `npm run build`.
- `tests/reading-lab.test.ts`, `tests/reading-observation.test.ts`, `tests/social-readings.test.ts`.
- `scripts/verify-reading-lab.mjs`: comparables, escenarios, replay, condiciones, confirmación de publicación, reintentos del historial, temas, accesibilidad y nieve en 1440/768/390/320.
- `scripts/verify-notebook.mjs`: regresión de los flujos existentes de La libreta.

Las cuentas y publicaciones usadas en Playwright son respuestas interceptadas en el navegador; las pruebas de persistencia usan SQLite en memoria. No se publican mensajes de prueba en la comunidad real.
