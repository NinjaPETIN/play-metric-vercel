# Control de experiencia

Cada cambio pasa por ESLint sin advertencias, TypeScript, pruebas de datos y permisos, compilación y una prueba HTTP del servidor de producción. La prueba HTTP verifica las entradas principales, estilos, recursos y protección de comunidad. No publica contenido ni necesita cuentas reales.

Antes de publicar cambios de interfaz, revisar en escritorio y en un ancho móvil de 390 px:

| Recorrido | Resultado esperado |
| --- | --- |
| Activar concentración y recargar | Conserva la preferencia de esa cuenta; mantiene filtros accesibles y oculta contexto lateral, chat y avisos |
| Abrir filtros en celular | Panel inferior desplazable; botones de aplicar y limpiar alcanzables; foco y cierre correctos |
| Abrir una ficha y volver | Recupera selección, tarjeta y posición de la lista |
| Comparar jugadores | Escala y línea comunes, fechas reales y muestra de cada jugador; período común sin rellenar datos |
| Recibir aviso en vivo | Franja cerrada; detalles solo al ampliarla; no tapa el gráfico al aparecer |
| Compartir una estadística | El PNG descargado coincide con la imagen de la vista previa; cambiar formato o tema invalida la descarga anterior |
| Buscar en comunidad | Publicaciones, análisis y personas diferenciados; respeta bloqueos y contenido eliminado |
| Silenciar un canal | Conserva lectura y escritura, elimina sus avisos y mantiene los demás canales independientes |

Revisar ambos temas, navegación con teclado, foco visible y movimiento reducido. Las capturas o cuentas de prueba no se incorporan a producción. La prueba HTTP no sustituye la revisión visual responsive.
