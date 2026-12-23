# Criterio visual y movimiento de Statlane

La referencia de video se aplica como método de trabajo: dirección visual, revisión de calidad, movimiento con origen, profundidad al desplazarse y verificación real en navegador.

## Dirección
- Producto: análisis NBA en español, con información comparable y comunidad. La lectura de datos tiene prioridad sobre la decoración.
- Bosque sigue siendo la identidad: tonos verdes, contraste claro/oscuro, Poppins para lectura y números tabulares. Mantener la ubicación y el orden de las secciones.
- Portada: jerarquía editorial, materiales sobrios, motivos de cancha y profundidad decorativa. Acceso: lectura directa y campos estables. Aplicación: respuesta rápida y controles consistentes.
- Referencia de movimiento: [Emil Kowalski, Good vs Great Animations](https://emilkowal.ski/ui/good-vs-great-animations). Menús desde su disparador; curvas ease-out; evitar animar información funcional que debe poder compararse inmediatamente.

## Implementación
- CSS: design-craft.css contiene tiempos compartidos (140 ms controles, 220 ms paneles), origen de menús y ayudas; el módulo de la portada conserva la geometría.
- DesignMotion usa IntersectionObserver y Web Animations API para una única entrada por elemento. Los datos, los encabezados con llamadas a la acción y el acceso aparecen con opacidad suave; las superficies de presentación pueden desplazarse 10 px.
- El contenido siempre existe y está visible sin JavaScript, sin soporte de animación y tras una cancelación. El foco cancela la entrada del contenedor antes de interactuar.
- data-craft-reveal marca explícitamente los elementos; data-craft-order escalona hasta tres intervalos de 45 ms. Sin escanear y animar las filas de estadísticas ni las jugadas en vivo.
- La profundidad de la portada solo modifica el fondo decorativo, con un máximo de 24 px y un único requestAnimationFrame por evento. Se limita a escritorio con puntero fino.
- Cambiar la preferencia de movimiento o salir de la pestaña cancela las entradas activas. La nieve conserva su implementación y su movimiento suave propio.
- No introducir dependencias de animación, bloquear navegación, retrasar acciones, interceptar el scroll ni animar alturas de formularios.

## Verificación
- Playwright: 1440, 390 y 320 px, temas claro y oscuro, foco/teclado, cancelación, movimiento reducido, visibilidad sin JavaScript, profundidad decorativa, menús y orden de secciones.
- Revisar capturas del viewport y de estados interactivos. Las capturas con datos de prueba no sustituyen la lectura de los datos reales.
- Ejecutar compilación, chequeos de código y recorridos de cliente antes de publicar.
