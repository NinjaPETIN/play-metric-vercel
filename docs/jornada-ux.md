# Jornada y experiencia compartida

El inicio y Partidos separan los encuentros en En vivo, Próximos, Marcadores en actualización y Finalizados, con cantidades por grupo. Solo una lectura vigente puede aparecer como en vivo. Se conserva la fecha de Argentina y se muestran todos los cruces. Los marcadores resaltan cambios reales; no animan el primer valor ni cada consulta.

Partidos incorpora siete fechas con cantidades filtradas por competición y equipo, selector nativo y regreso a Hoy. Sin calendario confirmado no se muestran ceros inventados. Los modos de varios días incluyen la fecha en cada tarjeta.

En PC los filtros avanzados están en línea; en celular se abren en una ventana inferior. Aplicar confirma el borrador; Escape, cerrar y tocar el fondo lo descartan. Las etiquetas permiten quitar filtros individualmente. La vista rápida conserva una sola acción principal por tarjeta.

Fecha, modo, competición, búsqueda y selección se conservan por cuenta en sessionStorage e historial del navegador, con validación, límites y vigencia de 24 horas. Al volver de un partido se recuperan la tarjeta, el foco y el desplazamiento. No se agregan búsquedas privadas a los enlaces de partidos ni se comparten preferencias entre cuentas.

Los controles nativos, tablas y ventanas usan los tokens existentes de claro/oscuro. Se reservan bloques de carga para tarjetas y vista previa. La nieve sigue siendo una capa independiente en movimiento.

Las tarjetas compactas priorizan equipos, marcador y estado. Dos columnas aprovechan PC cuando hay espacio; en celular se mantiene una columna con áreas táctiles de 44 px. Las estrellas comparten el pie con una única acción de vista rápida. El orden de favoritos se conserva por cuenta.

La vista rápida es lateral y fija en PC; hasta 1100 px usa un diálogo inferior nativo, con bloqueo del fondo, cierre por Escape/fondo y restitución del foco. Las flechas siguen el orden visible de los grupos. Se consultan parciales, líderes y cinco jugadas recientes con datos de la fuente; las estadísticas faltantes no se inventan. El historial y descanso son desplegables.

Una barra compacta mantiene fecha, cantidad y acceso a los filtros durante el desplazamiento. Desde el detalle se puede elegir otro encuentro del mismo día de Argentina y competición. Los filtros de la Mesa acompañan al perfil completo; los gráficos de Inicio, Mesa y ficha añaden el resultado verificado cuando está disponible. Las transiciones respetan la preferencia de movimiento reducido y no alteran la nieve.

## Resumen del partido

La vista Resumen adopta una distribución de transmisión deportiva: cancha de madera con una sola jugada y actividad reciente a la izquierda; parciales, comparación de equipos y quintetos confirmados a la derecha. Hasta 1000 px las columnas se apilan; las tablas mantienen su desplazamiento interno. La planilla completa permanece en Estadísticas, con formatos Esenciales/Todas y ficha del jugador.

Los quintetos solo aparecen con los cinco jugadores confirmados y datos vigentes; los titulares no se usan para adivinar quién está en cancha. La evolución del marcador y el historial/planteles se consultan en desplegables; el contexto histórico se carga al abrirlo. Las jugadas seleccionadas se distinguen y conservan la función de regresar al directo/final. En partidos terminados se abre el último cuarto disponible del historial.

Los porcentajes se calculan sobre aciertos e intentos acumulados. Una estadística faltante se muestra como desconocida; 0/0 no se transforma en 0%. Se mantienen los tiros sin coordenadas sin inventar una posición, los tiempos muertos y los estados de tiro anotado/fallado.

`node --import tsx scripts/verify-match-broadcast.mjs` utiliza un servidor de producción local, base desechable y respuestas sintéticas. Revisa 320, 390, 768 y 1440 px, temas claro/oscuro, distribución, quintetos, planilla completa, ficha individual, reproducción, actualización y fin de partido. No consulta ni modifica cuentas reales.

La cancha conserva las coordenadas informadas para rebotes, robos y pérdidas en un campo separado del origen del tiro. Un punto violeta distingue el rebote; el aro se orienta según sea defensivo u ofensivo. La ficha mantiene jugador/equipo y reloj, y se puede volver a esa acción desde el historial. Los valores ausentes, negativos o de relleno no se dibujan ni se sustituyen por el último tiro. Las bandejas y volcadas sin distancia escrita solo usan una posición válida cercana al aro. El marcador principal y la nieve permanecen intactos.
