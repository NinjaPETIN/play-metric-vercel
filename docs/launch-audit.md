# Revisión de publicación: 20 puntos

Revisión del 22 de diciembre de 2026. Alcance: Statlane, con los servicios y las funciones efectivamente disponibles. Este informe diferencia implementación técnica de los datos y decisiones legales que debe completar el operador.

| # | Punto | Resultado y comprobación |
|---|---|---|
| 1 | Privacidad | Página pública actualizada para cuentas, comunidad, referidos, proveedores, retención y derechos de la Ley 25.326. **Pendientes: identificación real del responsable y revisión de proveedores/transferencias internacionales.** |
| 2 | Términos | Página pública, precios existentes y activación por códigos; no promete cobros o liquidaciones automáticos. Incluye atención, bajas y arrepentimiento sin cuenta. **Pendiente: identificación del prestador y revisión legal final.** |
| 3 | Secretos | Variables privadas permanecen en servidor; `.env*` excluido de Git salvo el ejemplo vacío. Inspección del paquete estático sin identificadores de secretos de servidor. APIs privadas rechazan invitados. No sustituye una auditoría de penetración. |
| 4 | HTTPS | Despliegue HTTPS y cabecera HSTS de un año; se conservan CSP con nonce, bloqueo de frames y `nosniff`. Prueba HTTP del build verifica las cabeceras. |
| 5 | Cookies | Elección explícita, métricas apagadas inicialmente, rechazo y retiro disponibles. No hay barrera para usar el producto. Se prueba ausencia de eventos antes del consentimiento, borrado del identificador al retirarlo y espera segura de los controles mientras carga JavaScript. |
| 6 | SEO | Títulos y descripciones propios, canonical de páginas públicas, consultas de trabajo excluidas de indexación. Pruebas de metadata y HTTP. |
| 7 | Compartir | Imagen social de 1200 × 630 con tipografía local e identidad Bosque; Open Graph y Twitter con imagen grande. Se valida el PNG real generado. |
| 8 | Favicon | SVG existente accesible y válido. Verificación HTTP. |
| 9 | Sitemap/robots | Incluye planes, partners y documentos públicos; excluye APIs, cuenta, administración y rutas de autenticación. No se usan robots como control de autorización. |
| 10 | Imágenes accesibles | Imágenes con atributo `alt`; se conserva `alt` vacío en decoración. Prueba DOM y revisión de accesibilidad. |
| 11 | Peso de imágenes | Se conserva optimización de Next Image y se ajusta `sizes` del retrato de portada a sus tamaños reales de PC y celular. |
| 12 | Carga | Tipografía local con caché explícita y tamaño de imagen ajustado. Medición puntual de la portada pública previa al cambio: LCP 704 ms, CLS 0,00186 en Chromium de escritorio. Es una medición de laboratorio sin limitación de red; no representa experiencia de todos los usuarios ni datos de campo. |
| 13 | Contraste/accesibilidad | Corregidos enlaces que dependían solo del color, contraste de acción Pro y semántica de reparto de afiliados. Axe con reglas WCAG 2 A/AA y 2.1 AA: seis páginas públicas, dos temas y tres anchos; sin infracciones detectadas. La prueba automática no certifica accesibilidad completa. |
| 14 | Celular | Navegación y formularios probados con 1440, 390 y 320 px, modo claro/oscuro, mouse/táctil/teclado y límites del viewport. Son pruebas en navegador emulado, no en todos los equipos físicos. |
| 15 | Error 404 | Pantalla propia con vuelta al inicio, exploración y ayuda; respuesta HTTP 404 y `noindex` comprobadas. |
| 16 | Enlaces | Prueba HTTP de diez páginas públicas y 22 destinos internos; pruebas funcionales de navegación, cuenta, partidos y laboratorio. Los enlaces de autenticación requieren además configuración del proveedor. |
| 17 | Formularios | Validación nativa y servidor, contenido/tamaño/origen limitados, envío POST sin datos personales en la URL, estados de espera/error, reintento con identificador y constancia persistida. |
| 18 | Antispam | Campo trampa, límites globales y por conexión, protección de origen y cuerpos acotados. No se incorpora un CAPTCHA ni un servicio externo sin necesidad. |
| 19 | Métricas | Medición propia opcional, identificador separado de la cuenta y eventos acotados; sin correo, nombre, búsquedas o URL completa. Se comprueba retiro aun con fallos de almacenamiento. |
| 20 | Acción principal | Portada conserva «Crear cuenta gratis» y acceso a explorar; recorrido de ingreso/retorno y enlaces de planes probados. No se reubican las secciones existentes. |

## Atención y derechos

`/ayuda` admite consulta, acceso, rectificación, supresión, arrepentimiento y baja sin sesión ni aceptación de métricas o consentimiento opcional. Se informa del uso necesario de los datos sin añadir una casilla obligatoria para ejercer un derecho. Devuelve una constancia después de persistir el pedido. `/admin/solicitudes` exige cuenta administradora y muestra hasta 100 pedidos vigentes, pendientes primero. Marcar como gestionado **solo cambia el estado**: el administrador debe responder, verificar identidad cuando corresponda y ejecutar la gestión efectiva por los medios adecuados.

Los pedidos caducan a los 180 días; los vencidos se excluyen y se depuran progresivamente al procesar actividad. No se envían correos, devoluciones o bajas automáticamente. La entrega de mensajes reales de recuperación/registro sigue dependiendo de Supabase y su configuración de correo.

La conexión usa límites privados derivados de `COLLECTOR_SECRET` cuando está configurado; sin él se aplica un cupo compartido conservador. El cupo compartido también se usa fuera de la infraestructura de confianza. Revisar esta variable privada al operar el servicio; nunca ponerla en variables `NEXT_PUBLIC_*`.

## Datos que faltan antes de cerrar lo legal

Configurar valores reales en servidor: `LEGAL_HOLDER_NAME`, `LEGAL_CONTACT_ADDRESS`, `LEGAL_CONTACT_EMAIL` y `LEGAL_TAX_ID` cuando corresponda. No hay nombre, domicilio, CUIT ni correo ficticios. Administración muestra el pendiente. El formulario público no reemplaza la identificación legal del responsable.

Revisar con asesoría local la inscripción y obligaciones aplicables, condiciones de contratación, impuestos, proveedores y transferencias internacionales. Definir también área responsable y horarios reales de atención, y validar la presentación destacada de los enlaces de baja/arrepentimiento en el primer acceso. Antes de habilitar cobros deben completarse identificación del prestador, información de precio final/impuestos, proveedor de pago y procedimiento efectivo de baja y devolución.

Referencias primarias consultadas:

- [Ley 25.326, texto actualizado](https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion), especialmente información al titular, seguridad, transferencias y derechos.
- [AAIP: derechos de las personas](https://www.argentina.gob.ar/aaip/datospersonales/derechos).
- [Disposición 954/2025](https://www.argentina.gob.ar/normativa/nacional/disposici%C3%B3n-954-2025-417152/texto), botones de arrepentimiento y baja. Reemplaza las Resoluciones 316/2018 y 424/2020; no se presentan estas últimas como regulación vigente.

## Comprobaciones reproducibles

Usar Node 22 y las dependencias del lockfile.

```sh
npm run check
npm run build
npm run check:browser
node scripts/verify-launch-http.mjs
npm run check:auth
npm audit --omit=dev
```

`check:browser` usa base y datos sintéticos descartables. Incluye `verify-launch.mjs`, que registra pedidos únicamente en esa base local: no ejecutarlo directamente contra producción. `verify-launch-http.mjs` es de lectura y envía únicamente cuerpos inválidos para comprobar rechazo, sin registrar solicitudes. `check:auth` usa un proveedor simulado, no manda correos reales y reconstruye el build con su configuración de prueba; reconstruir normalmente después.

Resultados locales: lint sin advertencias, TypeScript y 299 pruebas aprobadas; build de producción aprobado; recorrido completo de producto en 1440/390/320 px aprobado; registro y recuperación con proveedor simulado en 1440/768/390/320 px aprobados; bandeja de atención con datos simulados: gestionar, reabrir, error recuperable y límites de pantalla aprobados. Auditoría de dependencias de producción: cero vulnerabilidades conocidas. Estas comprobaciones corresponden al build local; el despliegue se verifica por separado.
