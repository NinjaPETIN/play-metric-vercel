# Statlane: nueva arquitectura visual

La portada invita a explorar; el laboratorio concentra la lectura de datos; la jornada reúne partido y conversación. El cambio modifica la composición y la navegación, conservando datos, rutas, permisos y funciones existentes.

## Referencias consultadas

- [Linear: A calmer interface for a product in motion](https://linear.app/now/behind-the-latest-design-refresh): navegación con menos protagonismo, acciones previsibles y estructura sin exceso de separadores.
- [FotMob](https://www.fotmob.com/): separación clara entre jornada, filtros y contenidos complementarios.
- [NBA Games](https://www.nba.com/games): partido como entrada a marcador, estadísticas y seguimiento.

Estas referencias informan decisiones de UX; no se copian sus marcas ni interfaces.

## Composición implementada

- Portada pública: cabecera horizontal, título editorial, fotografía y dos entradas de lectura; jornada real, herramientas y preguntas frecuentes. Las visualizaciones de demostración se identifican como ejemplos.
- Inicio: portada editorial, catálogo en mosaico y contexto complementario; arranca con seis jugadores y permite ampliar la lista.
- Laboratorio y fichas: navegación superior, búsqueda global e inspector con estadística, línea, período y localía. El acceso a equipos se conserva en un panel con foco atrapado y cierre mediante Escape.
- Jornada: selector contextual de partidos, centro del encuentro con marcador real, seguimiento o contexto y conversación en el canal NBA existente. No se inventan coordenadas, partidos ni canales privados.
- Partido completo: seguimiento y cancha como superficie principal; conversación opcional junto al contenido.
- Comunidad y perfil: cabecera común horizontal, lectura amplia y panel complementario; se conservan formularios, fotos, roles, moderación, borradores y permisos.

## Límites preservados

No se cambia la suscripción necesaria para comparar jugadores, no se gastan consultas por previsualizar tarjetas, no se fabrican datos cuando falta cobertura y no se reemplazan las verificaciones de acceso por lógica visual. Se mantienen los temas claro/oscuro, tamaños de lectura, paletas y densidades.

## Verificación

Validación local: 208 pruebas aprobadas, ESLint sin advertencias, TypeScript y compilación de producción correctos. La prueba HTTP comprobó portada, laboratorio, jornada, inicio de sesión, privacidad y ficha de ejemplo; también verificó estilos disponibles y acceso protegido a comunidad y preferencias. La revisión visual local incluyó portada y navegación en PC y celular, cierre con Escape y devolución del foco.


La revisión del sitio publicado comprobó la ficha de ejemplo con una línea de 20,5 y cinco partidos, su actualización en gráfico y resumen, el menú móvil, el catálogo inicial de seis jugadores y el cambio entre seguimiento y contexto del calendario. No había una sesión iniciada disponible para verificar visualmente los formularios privados de comunidad y perfil; sus controles de acceso se verificaron mediante las pruebas existentes y la prueba HTTP.

