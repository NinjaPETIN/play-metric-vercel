# La previa

La previa vive dentro de cada partido, debajo de su cabecera. Se abre inicialmente en encuentros programados y permanece disponible para comparar después del final. Inicio destaca un próximo encuentro sin añadir otra ruta de navegación.

El marcador previsto combina ataque propio y puntos permitidos por el rival. Cada equipo requiere 8 antecedentes de la misma competición, anteriores a la fecha objetivo. Se ponderan L10 (70%) y hasta 30 (30%); la localía se estima con anteriores partidos y se limita a 3 puntos por equipo. Los rangos usan residuos históricos centrales del 80% cuando hay calibración suficiente; su cobertura observada se informa en Método. Sin ella el rango se identifica como orientativo.

La validación recalcula hasta 180 partidos en orden cronológico, con antecedentes propios para cada fecha. El primer 60%, separado por fechas completas, calibra rangos y cinco grupos de margen; el resto valida. Una probabilidad solo aparece con al menos 30 casos de validación, 25 casos comparables de calibración, Brier mejor que la frecuencia local de referencia y sesgo medio de calibración no mayor a 0,10. No se prometen aciertos ni rentabilidad.

Los jugadores requieren 8 partidos recientes, registros ligados a los encuentros confirmados, y al menos 15 minutos previstos. Se usan producción por minuto L5/L10/historial (30/50/20%) y minutos L5/L10 (60/40%, máximo 42). El rango individual es una desviación histórica, no un intervalo calibrado. Las bajas y el descanso aportan contexto; no generan coeficientes inventados. Los intentos solo se proyectan cuando hay muestra publicada suficiente.

Las lecturas previas de las próximas 24 horas se registran de forma atómica e inmutable en provider_cache cuando la conciliación está verificada. Se conservan 120 días, con un máximo de 1200 registros. La clave incorpora versión, temporada, partido y horario: un encuentro reprogramado no reutiliza su lectura original. La lectura pública también intenta registrar antes del inicio; el proceso ya existente de registro de La libreta captura los próximos partidos automáticamente. No se requiere una nueva tarea programada ni publicar secretos.

Al finalizar se exige el partido exacto (identificador, equipos, fecha, hora y competición) y la planilla exacta del jugador. Sin planilla se muestra pendiente; no participar no equivale a cero. Las reconstrucciones con datos anteriores se identifican y no se contabilizan como lecturas registradas. Método presenta la validación retrospectiva y, por separado, las últimas 60 lecturas registradas con sus resultados reales.

Cada tarjeta conserva rival, jugador, temporada, estadística y fin de muestra al abrir el análisis. La libreta recibe el contexto del encuentro; los tiros intentados abren ese contexto sin inventar una selección en un mercado que La libreta no ofrece. El usuario puede abrir el análisis completo desde allí.

Se comprueban novedades al recuperar visibilidad y cada minuto. Las novedades semánticas se ofrecen para revisar y aplicar sin reemplazar la lectura visible. Un fallo conserva la última lectura y ofrece reintento. Los controles son manuales, funcionan con teclado y no modifican la nieve animada.


La comparación final presenta Previsto, Real y Diferencia (Real menos Previsto). Un valor faltante permanece pendiente y un jugador sin participación no se trata como cero. Los cambios de horario, disponibilidad y minutos se muestran como avisos sobre la lectura inmutable; las bajas requieren un reporte fresco y los minutos requieren historial verificado. El duelo mantiene una escala común y permite abrir la muestra del jugador. La estadística, el duelo y la selección del gráfico se conservan por cuenta durante la sesión.

En celular, el marcador inferior empieza compacto incluso con partidos en vivo, respeta la expansión manual y se oculta junto con la navegación al abrir el teclado. El retorno desde perfiles conserva filtros, selección y posición de lectura en las vistas compatibles. La nieve permanece activa.
