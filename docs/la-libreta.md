# La libreta

Ruta: `/libreta`, accesible desde Inicio y Partidos. Mantiene el shell, los temas y la nieve existentes.

## Datos y estimación

`GET /api/libreta` devuelve una vista pública acotada, sin historial completo ni datos de cuenta. El modelo v1 usa únicamente partidos anteriores a la fecha del encuentro y excluye partidos empezados, jugadores sin muestra reciente suficiente y jugadores reportados como fuera. Las lecturas se generan para encuentros de temporada regular de los próximos siete días; el filtro de fecha usa Argentina.

La producción por minuto combina L5 (30%), L10 (50%) y temporada (20%). Los minutos previstos combinan L5 (60%) y L10 (40%), con tope de 42. La defensa rival ajusta hasta ±6% respecto al promedio de equipos con cobertura suficiente. No se inventa un ajuste por localía, bajas o posición. El rango es una desviación estándar histórica alrededor de la estimación; no es un intervalo calibrado ni una probabilidad de acierto.

Las líneas son referencias estadísticas de Statlane, derivadas de temporada. No se integra un proveedor de cuotas. El método se muestra en la interfaz. La selección destacada se ordena automáticamente por distancia normalizada a la referencia y minutos, sin atribuirla a una persona.

## Cuenta e historial

`GET/POST /api/account/libreta` exige sesión. Las escrituras validan origen, JSON y esquema estricto; solo aceptan acción e identificador. El servidor recupera la selección vigente antes de guardar. El cliente no decide la proyección, línea, hora ni resultado.

Cada cuenta guarda hasta 100 selecciones con instantánea inmutable y fecha del servidor. Guardar otra vez el mismo identificador conserva la primera instantánea. No se pueden guardar selecciones después de iniciado el partido. Los datos privados no se cachean públicamente.

El historial se resuelve al consultar la libreta, también durante la actualización periódica visible. Exige un partido final confirmado y un registro con el mismo partido, jugador y equipo. Sin esa planilla queda pendiente. Una igualdad es neutral y una ausencia solo se marca cuando existe un registro explícito de no participación. Se consultan temporadas anteriores cuando corresponde. La libreta es personal: no se publica un registro de rendimiento editorial ni se declara una tasa de acierto del modelo.

## Verificación

- `tests/notebook.test.ts`: exclusión de información futura, referencias exactas, requisitos de muestra, ajuste defensivo limitado y resolución del partido correcto.
- `tests/notebook-store.test.ts`: aislamiento entre cuentas, límite de capacidad, concurrencia e inmutabilidad.
- `scripts/verify-notebook.mjs`: PC/celular, filtros, teclado, errores y reintentos, guardado, historial, borrado, ambos temas, accesibilidad y nieve en movimiento. Todos sus datos y cuentas son fixtures exclusivos de navegador.

Este modelo inicial todavía no tiene una evaluación predictiva retrospectiva independiente ni calibración. No presentar su rango o su histórico como precisión validada.
