# Afiliados de Statlane

## Condiciones implementadas

- El código pertenece a una cuenta y requiere aprobación del administrador configurado.
- El tipster recibe 70% del **neto del primer pago confirmado** del referido. Las renovaciones, cambios posteriores de plan y accesos gratuitos no generan comisión.
- Base neta en centavos USD: máximo entre cero e importe efectivamente cobrado después de descuentos, menos impuestos, gastos de cobro y reembolsos, sumando los impuestos/gastos realmente recuperados en reembolsos.
- Comisión redondeada hacia abajo al centavo. Statlane conserva el resto. El porcentaje queda guardado en el cobro para que los ajustes no dependan de cambios futuros.
- Primer código válido conservado en cookie HttpOnly, SameSite=Lax y Secure en HTTPS durante 30 días. Al iniciar sesión se asocia una sola cuenta, sin permitir autorreferidos. La primera compra debe ocurrir dentro de 30 días de asociar la cuenta.
- Una renovación no reemplaza una primera compra reembolsada. Los movimientos no se borran al pausar un código.
- Las comisiones maduran 30 días después del cobro; las liquidaciones se registran manualmente contra saldo disponible. Un reembolso posterior puede generar un saldo negativo que se compensa con futuras comisiones.

## Recorridos

- `/afiliados`: solicitud de código y aceptación de condiciones; métricas privadas; enlace y código; cobros y liquidaciones del tipster.
- Misma página para el administrador: aprobar/pausar/reactivar; cantidades e importes; registrar cobro externo confirmado, reembolso y transferencia realizada; exportar hasta los 200 cobros recientes a CSV.
- `/r/CODIGO`: valida el código activo y dirige a Planes. La página informa el vínculo comercial y aclara que no cambia el precio. No registra una venta ni una visita como ingreso.
- Cuenta y menú de usuario enlazan al programa. No se alteran precios, descuentos ni derechos de Pro/Elite.

## Estado de los pagos

**No hay proveedor de pagos conectado.** Ninguna acción de este módulo cobra una tarjeta, concede una suscripción ni envía dinero. La administración solo registra movimientos externos que confirma como ya realizados, con su referencia original. No deben registrarse importes estimados ni ventas ficticias.

Al conectar facturación: usar eventos firmados y verificados del proveedor, confirmar pago capturado (no sesión de checkout creada), verificar USD, importe, gastos y fecha; registrar los pagos en orden y reconciliar el historial real para distinguir el primer pago de una renovación, incluyendo clientes anteriores al programa. No enviar importes desde el navegador como fuente de verdad para un webhook. Los métodos del almacén pueden reutilizarse detrás de esa verificación. La integración automática aún no está implementada.

## Almacenamiento y controles

Tablas nuevas e independientes `affiliate_partners`, `affiliate_referrals`, `affiliate_payments`, `affiliate_payouts` y `affiliate_audit`. Se preparan idempotentemente al acceder al programa. No se modifica ni migra el histórico NBA ni los códigos de acceso promocional.

Escrituras financieras bajo transacción, referencias únicas e idempotencia con comparación del contenido. Las referencias repetidas con otros datos se rechazan. Las devoluciones no pueden superar el cobro y las liquidaciones no pueden superar el saldo maduro. Auditoría separada y sin rutas de edición/borrado. CSRF, validación estricta, importes enteros y límites de solicitudes por cuenta. Rutas administrativas protegidas en el servidor. Respuestas privadas sin caché. El tipster no recibe los identificadores/correos de sus referidos ni las referencias originales de cobros o transferencias.

`npm run check` cubre cálculos, primer pago, renovaciones, impuestos/gastos recuperados, ajustes después de liquidar, duplicados, concurrencia y denegación de acceso. `npm run check:browser` incluye solicitudes y consentimiento, gestión, formularios, CSV y diseño en PC y celular. Las pruebas usan datos sintéticos y no envían dinero ni escriben en cuentas reales.

## Centro Partners (rediseño)
- /partners: portada pública enlazada desde el pie del inicio; simulador en centavos basado en el catálogo vigente, con descuentos y costes editables. Las cifras son ejemplos de primer pago, nunca saldo ni promesa de ingresos.
- Panel privado con navegación a secciones, saldo maduro, gráfico de seis meses según los cobros disponibles y conversión histórica registro/primer pago. Los cobros listados están limitados; los totales conservan todo el histórico.
- Kit propio: texto que identifica el enlace comercial y piezas PNG/SVG de historia o publicación generadas en el navegador, sin enviar datos a terceros. Bloqueado mientras el código no esté activo.
- Informe CSV personal sin referencias privadas; filtro por plan; tarjetas desplegables en celular y tabla en PC. El libro administrativo conserva los comprobantes.
- Administrador: búsqueda y filtros de solicitudes/activos/pausados, accesos a revisiones y transferencias, operaciones externas confirmadas. Se preservan reglas, plazos y controles financieros.
