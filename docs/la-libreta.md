# La libreta

Ruta: `/libreta`, accesible desde Inicio y Partidos. Mantiene el shell, los temas y la nieve existentes.

## Datos y estimación

`GET /api/libreta` devuelve una vista pública acotada, sin historial completo ni datos de cuenta. El modelo v1 usa únicamente partidos anteriores a la fecha del encuentro y excluye partidos empezados, jugadores sin muestra reciente suficiente y jugadores reportados como fuera. Las lecturas se generan para encuentros de temporada regular de los próximos siete días; el filtro de fecha usa Argentina.

La producción por minuto combina L5 (30%), L10 (50%) y temporada (20%). Los minutos previstos combinan L5 (60%) y L10 (40%), con tope de 42. La defensa rival ajusta hasta ±6% respecto al promedio de equipos con cobertura suficiente. No se inventa un ajuste por localía, bajas o posición. El rango es una desviación estándar histórica alrededor de la estimación; no es un intervalo calibrado ni una probabilidad de acierto.

Las líneas son referencias estadísticas de Statlane, derivadas de temporada. No se integra un proveedor de cuotas. El método se muestra en la interfaz. La selección destacada se ordena automáticamente por distancia normalizada a la referencia y minutos, sin atribuirla a una persona.

## Cuenta e historial

`GET/POST /api/account/libreta` exige sesión. Las escrituras validan origen, JSON y esquema estricto; al guardar aceptan identificador, referencia entre 0,5 y 200 en pasos de 0,5 y dirección Más/Menos. El servidor recupera la selección vigente, recalcula el histórico con esos controles y conserva la proyección del modelo. El cliente no puede decidir la proyección, la hora ni el resultado.

Cada cuenta guarda hasta 100 selecciones con instantánea inmutable y fecha del servidor. La identidad incluye encuentro, jugador, estadística, referencia y dirección: permite distintos escenarios y conserva la primera instantánea de cada uno. Las claves antiguas siguen disponibles sin reescribirlas. No se pueden guardar selecciones después de iniciado el partido. Los datos privados no se cachean públicamente.

El historial se resuelve al consultar la libreta, también durante la actualización periódica visible. Exige un partido final confirmado y un registro con el mismo partido, jugador y equipo. Sin esa planilla queda pendiente. Una igualdad es neutral y una ausencia solo se marca cuando existe un registro explícito de no participación. Se consultan temporadas anteriores cuando corresponde. La libreta es personal: no se publica un registro de rendimiento editorial ni se declara una tasa de acierto del modelo.

## Verificación

- `tests/notebook.test.ts`: exclusión de información futura, referencias exactas, requisitos de muestra, ajuste defensivo limitado y resolución del partido correcto.
- `tests/notebook-store.test.ts`: aislamiento entre cuentas, límite de capacidad, concurrencia e inmutabilidad.
- `scripts/verify-notebook.mjs`: PC/celular, filtros, teclado, errores y reintentos, guardado, historial, borrado, ambos temas, accesibilidad y nieve en movimiento. Todos sus datos y cuentas son fixtures exclusivos de navegador.

## Experiencia y novedades

La tarjeta permite ajustar referencia y dirección, con validación inmediata, histórico y gráfico coherentes, y retorno a la referencia Statlane. La proyección numérica permanece independiente de la referencia. El contexto ampliado se despliega a demanda. Elegir otra fecha cambia «Hoy» a «Selecciones» y la cartelera separa próximos, en juego y finalizados.

El guardado muestra una confirmación temporal fuera del flujo para evitar saltos y ofrece abrir la selección. El borrado exige confirmación. Guardadas e historial filtran por jugador/equipo, estadística y estado. Cada resultado compara valor real y proyección original; los pendientes explican qué dato falta.

El historial y el reporte de disponibilidad muestran sus fechas de lectura por separado. La consulta privada compara la instantánea con el pronóstico y calendario actuales: avisa de cambios de proyección, horario y reporte individual sin sustituir la lectura original ni inferir disponibilidad de la ausencia de un reporte.

## Evaluación cronológica

`GET /api/libreta/evaluacion` calcula hasta las últimas 12 fechas históricas disponibles, anteriores al día UTC actual. Para cada fecha reconstruye producción, minutos y defensa exclusivamente con registros de días anteriores; no usa plantillas actuales, líneas actuales ni reportes de lesión actuales. Usa exactamente la misma función estimadora que las selecciones futuras.

Reporta cantidad de casos por estadística, error absoluto medio, raíz del error cuadrático medio, sesgo y error de la media L10 simple sobre los mismos casos. Se exige encuentro final confirmado y correspondencia de jugador/equipo/partido. Excluye ausencias y casos sin evidencia previa suficiente. El público recibe solo agregados, sin historiales individuales. La interfaz lo consulta a demanda dentro del método, con estados de carga y reintento.

Esta revisión es retrospectiva y condicionada a participación y cobertura de datos. No reproduce las bajas históricas, no evalúa de forma independiente el orden de recomendaciones y no calibra los rangos. No presentar sus resultados como garantía de precisión futura.

## Lectura y continuidad

La vista inicial muestra una lectura y dos alternativas; la cartelera se expande desde tres partidos. La referencia admite pasos de 0,5 y un segundo escenario sobre los mismos partidos. Comparar umbrales recalcula el histórico, nunca la estimación del modelo. Los empates no cuentan como aciertos.

Las guardadas se agrupan por encuentro, admiten fijación y resaltan inicios dentro de la próxima hora. Fijar modifica únicamente metadatos de la cuenta; no reescribe el pronóstico original. El contexto de navegación se guarda por cuenta en la sesión del navegador, con límites de tamaño y siete días de vigencia. Volver desde análisis restaura la vista. Compartir incluye solo jugador, fecha, estadística, dirección y línea, sin selecciones privadas ni acciones automáticas. Un enlace antiguo sin lectura vigente no reconstruye pronósticos.

## Calidad y registro prospectivo

Se contrastan finales recientes del calendario con encuentros importados y reportes de sincronización de calendario e historial. Sin comprobación reciente exitosa se informa verificación no disponible; no se afirma que no haya novedades.

El workflow game-sync registra lecturas mediante POST /api/libreta/registrar, autorizado con el servicio existente, después de reconciliar estadísticas. Solo registra la primera lectura elegible de cada versión/jugador/partido/mercado entre 15 y 120 minutos antes del inicio. Exige historial verificado y una lectura generada hace menos de cinco minutos, y rechaza escenarios personalizados o registros posteriores al comienzo. No se rellenan fechas pasadas. Los originales son inmutables, independientes de las libretas privadas y expiran a los 60 días; el registro está acotado a 10.000 casos.

GET /api/libreta/prospectiva publica únicamente agregados: resueltos, pendientes, excluidos, error absoluto, sesgo y comparación L10. Los resultados exigen partido y jugador exactos; una planilla faltante queda pendiente. Un horario adelantado que invalide la prueba previa excluye el caso. Un cambio de temporada excluye casos que no puedan comprobarse con el historial cargado. La evaluación retrospectiva sigue separada y etiquetada. La programación tiene reintentos normales del workflow, sin garantía de ejecución en el minuto exacto; el seguimiento comienza con la publicación, sin resultados inventados.

## Volumen de tiro

La selección destacada muestra los promedios de tiros de campo intentados (dobles y triples, sin libres) y triples intentados en la misma muestra exacta del gráfico. Cada métrica indica cuántos partidos tienen datos. Un cero registrado cuenta; una ausencia no se convierte en cero ni se imputa. Al enfocar, tocar o recorrer el gráfico con el teclado aparecen los intentos del partido correspondiente. Las referencias A/B no modifican la muestra ni este contexto de volumen. Los campos se incluyen en las nuevas lecturas originales sin reescribir selecciones históricas.

## Acceso principal

La libreta tiene un acceso directo después de Partidos en la navegación principal, con icono de cuaderno y estado activo propio, también al abrir enlaces compartidos. En celular aparece en la barra inferior, junto a las otras cinco secciones.

El acceso de navegación principal reemplaza los accesos anteriores de las cabeceras de Inicio y Partidos. La navegación móvil muestra un único enlace visible; los vínculos contextuales de análisis y partidos conservan su función específica.

## Controles y jornada compartida

La Jornada NBA del inicio muestra todos los encuentros de la fecha seleccionada por el día de Argentina, conservando la prioridad de partidos en vivo y equipos seguidos. La grilla se adapta desde cuatro columnas hasta una en teléfonos pequeños, sin carrusel ni recorte. La tira de marcadores de las demás secciones también conserva todos los partidos del proveedor. Los botones de acción comparten esquinas, altura mínima, foco de teclado y respuesta al pulsar, manteniendo la geometría independiente de los controles de gráficos.
