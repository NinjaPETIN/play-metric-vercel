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
| Cambiar densidad y recargar | Conserva vista completa o compacta por cuenta en ese navegador, sin quitar datos ni acciones |
| Ubicación del inicio | Jornada sobre la portada, seguimiento en la columna principal y noticias en la columna lateral; sin duplicarlos en un nuevo bloque |
| Cambiar opciones de lectura | Texto ampliado y paleta azul/naranja; símbolos y etiquetas permiten entender resultados sin depender del color |
| Consultar una barra del catálogo | Línea numérica dentro del gráfico, resultado y navegación con flechas; distingue empate y dato ausente |
| Buscar desde la cabecera | Agrupa jugadores, equipos, partidos y publicaciones; flechas, Enter y Escape; publicaciones requieren sesión y respetan permisos |
| Abrir un análisis compartido | Resume línea, muestra y filtros; conservar respeta la selección, empezar un análisis propio limpia los filtros |
| Descargar con paleta alternativa | Vista previa y archivo usan la misma paleta; cambiarla invalida el archivo anterior |
| Navegar el gráfico completo | Una entrada por teclado a las barras; flechas y Home/End consultan resultados; fecha real, línea y período legibles |
| Abrir filtros con el chat visible | Suspende el chat mientras se usan filtros o diálogos de cuenta, conservando tamaño, borrador y estado previo |
| Enfocar un control detrás del chat | En escritorio minimiza el chat para dejar visible el control, sin robar el foco |
| Escribir con teclado móvil | El chat adapta su altura al viewport visible y mantiene el campo y enviar alcanzables |
| Revisar una muestra vacía | Mensaje breve, causa y una acción principal; datos ausentes se distinguen de cero y carga de error |
| Volver de una ficha o partido | Recupera filtros y posición; el gráfico conserva el partido seleccionado para esa cuenta y muestra; abrir en otra pestaña no congela el desplazamiento de la original |
| Quitar una estadística o limpiar filtros del catálogo | Aviso con Deshacer; restaura la selección anterior; los errores de guardado revierten el cambio optimista |
| Escribir y cerrar un formulario social | Recupera borrador por cuenta, canal o publicación durante siete días en el mismo dispositivo; enviar limpia solo el texto enviado, descartar lo elimina; si no se puede guardar, lo informa |
| Pedir ayuda de una métrica | Explica línea, muestra o frecuencia con un ejemplo; Escape cierra la ayuda; el cruce defensivo conserva su desglose real |
| Igualar una comparación | Período común y cantidad igual son independientes; solo se cuentan datos válidos, nunca se completan valores ausentes con cero |
| Sincronizar opciones visuales | Densidad, texto y paleta viajan con la cuenta; una actualización parcial no pisa los demás campos; cambios pendientes sobreviven desconexión y recarga cuando el navegador permite guardarlos |

Revisar ambos temas, navegación con teclado, foco visible y movimiento reducido. Las capturas o cuentas de prueba no se incorporan a producción. La prueba HTTP no sustituye la revisión visual responsive.
