# Herramientas de análisis compartido

Las secciones conservan su ubicación. Los controles se agregan dentro de la cancha, el gráfico y el menú de opciones existente.

- **Lesiones:** cruz junto al jugador, en su ficha y en las listas. Se abre con mouse, teclado o toque. ESPN aporta el motivo, el estado y la fecha estimada de regreso cuando están publicados. La fecha de un reporte nunca se presenta como fecha de inicio de la lesión. Una estimación vencida se identifica como regreso sin confirmar.
- **Conversación por jugada:** el control de la cancha reúne publicaciones ligadas al identificador del partido y de la acción. El enlace abre ese mismo momento. Se mantienen la autenticación, la moderación, los bloqueos y los límites de publicación de la comunidad.
- **Comparación de tramos:** selecciona límites inclusivos por identificador de evento, incluso cuando dos acciones comparten reloj. Informa parciales y tiros registrados; no atribuye causalidad. Si falta el marcador anterior, el parcial aparece desconocido. La superposición requiere habilitarse expresamente.
- **Anotaciones:** el gráfico y la cancha permiten hasta seis trazos y una nota. Se guardan por cuenta y contexto en el dispositivo. Se pueden exportar a PNG o incluir explícitamente en un enlace. Al anotar la cancha se fija la jugada y se usa la vista desde arriba.
- **Continuidad:** los análisis abiertos de cuentas autenticadas se sincronizan con línea, filtros, compañero y muestra exactos. Se guardan hasta ocho análisis recientes durante siete días. Se retoman pulsando la pestaña, sin cambiar automáticamente una vista activa. Las cuentas invitadas conservan las pestañas locales.
- **Presentaciones:** en `Más opciones → Crear presentación`, cuatro tarjetas separan pregunta, resultados, contexto y conclusión editable. Cada una se descarga como PNG. Respeta la preferencia de lectura reducida.

## Verificación

`npm test` cubre validaciones, aislamiento de cuentas, enlaces y cálculos. `npm run check:browser` inicia una versión de producción con una base local descartable y datos sintéticos; prueba 1440, 390 y 320 píxeles, gestos táctiles, enlaces y archivos PNG. No inicia sesión en cuentas reales ni publica mensajes. La misma prueba se ejecuta en CI antes de dar por válida una actualización.
