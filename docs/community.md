# Comunidad de Statlane

`/comunidad` abre el feed para miembros autenticados. `/perfil` abre el perfil propio; los enlaces a otros perfiles usan `/comunidad?perfil=nombre`. El menú de la cuenta y la navegación principal incluyen accesos.

Incluye perfil editable, publicaciones con enlaces a análisis, comentarios, seguidores, me gusta, guardados privados y los canales general, NBA y ayuda. La actividad reúne seguidores, comentarios y reacciones recibidas. No se generan usuarios ni conversaciones de ejemplo.

Usa la autenticación existente y Turso. Las tablas `social_*` y sus índices se crean de forma idempotente en el primer acceso. No requiere claves nuevas. El chat consulta cada 10 segundos mientras la pestaña está visible; los mensajes persisten. Las listas de publicaciones, mensajes y comentarios se consultan por páginas de 30 registros.

La identidad proviene exclusivamente de la sesión del servidor. Las escrituras comprueban origen, tamaño, formato, cuotas de envío y permisos. El correo de la cuenta no se publica. Los bloqueos ocultan contenido en ambos sentidos y eliminan las relaciones de seguimiento previas. Los guardados y reportes son privados.

El administrador definido por `ADMIN_USER_ID` ve el panel de moderación: revisar reportes, ocultar contenido y restringir o habilitar publicaciones. Los autores pueden editar sus publicaciones y eliminar su contenido. La eliminación es lógica, incluyendo comentarios de una publicación eliminada.

Los perfiles admiten foto y portada JPG, PNG o WebP, con recorte y vista previa antes de guardar. Las imágenes se normalizan a WebP sin metadatos y se guardan en `social_media`; la foto se entrega a 480 × 480 y la portada a 1500 × 500. Las lecturas de imágenes requieren sesión y respetan bloqueos; los JSON de perfiles solo incluyen sus enlaces. Los cambios de identidad e imágenes se guardan en una transacción. El menú usa navegación inferior en celular y ventanas centradas para las acciones. La presencia indica actividad reciente, no una conexión permanente. El chat usa consultas periódicas, no WebSockets.

Validación: `npm run check`. `tests/community-store.test.ts` comprueba persistencia, propiedad, aislamiento de guardados, bloqueos, canales, paginación y moderación usando SQLite en memoria.
