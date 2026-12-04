# Comunidad de Statlane

`/comunidad` abre el feed para miembros autenticados. `/perfil` abre el perfil propio; los enlaces a otros perfiles usan `/comunidad?perfil=nombre`. El menú de la cuenta y la navegación principal incluyen accesos.

Incluye perfil editable, publicaciones con enlaces a análisis, comentarios, seguidores, me gusta, guardados privados y los canales general, NBA y ayuda. La actividad reúne seguidores, comentarios y reacciones recibidas. No se generan usuarios ni conversaciones de ejemplo.

Usa la autenticación existente y Turso. Las tablas `social_*` y sus índices se crean de forma idempotente en el primer acceso. No requiere claves nuevas. El chat consulta cada 10 segundos mientras la pestaña está visible; los mensajes persisten. Las listas de publicaciones, mensajes y comentarios se consultan por páginas de 30 registros.

La identidad proviene exclusivamente de la sesión del servidor. Las escrituras comprueban origen, tamaño, formato, cuotas de envío y permisos. El correo de la cuenta no se publica. Los bloqueos ocultan contenido en ambos sentidos y eliminan las relaciones de seguimiento previas. Los guardados y reportes son privados.

El administrador definido por `ADMIN_USER_ID` ve el panel de moderación: revisar reportes, ocultar contenido y restringir o habilitar publicaciones. Los autores pueden editar sus publicaciones y eliminar su contenido. La eliminación es lógica, incluyendo comentarios de una publicación eliminada.

Los perfiles admiten foto y portada JPG, PNG o WebP, con recorte y vista previa antes de guardar. Las imágenes se normalizan a WebP sin metadatos y se guardan en `social_media`; la foto se entrega a 480 × 480 y la portada a 1500 × 500. Las lecturas de imágenes requieren sesión y respetan bloqueos; los JSON de perfiles solo incluyen sus enlaces. Los cambios de identidad e imágenes se guardan en una transacción. El menú usa navegación inferior en celular y ventanas centradas para las acciones. La presencia indica actividad reciente, no una conexión permanente. El chat usa consultas periódicas, no WebSockets.

Validación: `npm run check`. `tests/community-store.test.ts` comprueba persistencia, propiedad, aislamiento de guardados, bloqueos, canales, paginación y moderación usando SQLite en memoria.

## Roles e insignias
La insignia CEO se deriva de `ADMIN_USER_ID`. El CEO administra moderadores y tipsters verificados desde Comunidad → Moderación → Equipo y verificaciones, con búsqueda por nombre o usuario y confirmación de cada cambio. Las asignaciones se guardan en `social_roles`; `social_role_audit` registra las altas y bajas y quién las realizó.
Los moderadores pueden revisar reportes, ocultar contenido y restringir publicaciones de miembros, pero no administrar insignias ni restringir al equipo. Un tipster verificado no recibe permisos de moderación. La verificación identifica un perfil revisado por el equipo; no acredita rentabilidad. Las insignias aparecen en perfiles, publicaciones, chat, comentarios y listas de personas, y permiten consultar su significado.
Los permisos se resuelven en el servidor en cada operación; no se aceptan indicadores de administrador ni roles enviados dentro del perfil. La revocación se aplica en la siguiente solicitud. `tests/community-roles.test.ts` verifica la separación de permisos, la protección del CEO, la búsqueda y el registro de cambios.

## Chat junto a las estadísticas
El encabezado de Comunidad incluye un acceso directo a `/?view=markets`. El escritorio de estadísticas incorpora `CommunityChatDock`, con un botón flotante para mostrar u ocultar el chat. En PC permanece disponible el resto del escritorio; en celular se abre como una ventana modal con cierre visible. Se adapta a la barra de marcadores y a su estado plegado.
`CommunityChat` se comparte entre el panel flotante y el chat completo. Usa los mismos canales, mensajes, insignias, reportes, bloqueos y permisos del servidor. Al cerrar el panel se desmonta el chat y se cancelan las consultas periódicas. El estado abierto/cerrado se recuerda por cuenta en almacenamiento local; el canal y los borradores se conservan en memoria al plegar el panel dentro de la misma página. El chat se carga dinámicamente al abrirlo.
Las actualizaciones no desplazan al lector si está revisando mensajes anteriores; en ese caso aparece un botón para ir a los mensajes nuevos. El chat consulta disponibilidad para publicar y moderar en el servidor. Una sesión vencida muestra el acceso a iniciar sesión y suspende las consultas hasta un reintento o al volver a la pestaña.
