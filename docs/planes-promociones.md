# Planes, promociones y temporada

- `/planes` es público y usa los colores reales del tema claro y oscuro.
- Precios de catálogo: Pro USD 4,99 por mes; Elite USD 9,99 por mes. Se guardan en centavos en `lib/plan-catalog.ts`.
- No hay proveedor de pagos conectado. Las tarifas son informativas y la activación continúa mediante códigos; no se simula un checkout ni se cobran renovaciones.
- Elite incluye las herramientas Pro, 24 análisis sincronizados y 30 días de conservación desde la última actualización. Gratis y Pro conservan sus 8 análisis y 7 días existentes.

## Compatibilidad de acceso

`AccountPlan.plan` mantiene `free | pro` por compatibilidad con los controles de herramientas existentes. `AccountPlan.tier` distingue `free | pro | elite`; usar `accountTier()` para identificar el nivel comercial y `tierLimits()` para la capacidad. El servidor determina ambos valores a partir de la membresía; los límites enviados por un cliente no se aceptan.

Los códigos nuevos indican Pro o Elite y siguen siendo de 30 días. Los códigos antiguos sin nivel se interpretan como Pro. El canje, el contador y la concesión permanecen en una transacción y se protegen mediante un nonce de canje. Un código Pro no reemplaza un Elite activo. Al mejorar un Pro permanente con un Elite temporal, se conserva una membresía de respaldo y Pro vuelve a estar disponible cuando termina Elite.

## Promociones generales

El propietario configurado como administrador encuentra el panel en `/cuenta#promociones`. Puede configurar porcentaje, título, mensaje, comienzo y finalización. La promoción se inicia desactivada: publicar código no publica un descuento inventado.

El porcentaje admitido es de 1 a 80 para campañas activas, con vencimiento obligatorio y hasta 90 días de duración. Los precios finales se redondean a centavos. La misma promoción se aplica a ambos niveles pagos, sin cambiar sus beneficios. Las fechas del formulario usan la zona horaria del dispositivo; los anuncios indican su vencimiento en hora de Argentina.

La API privada exige sesión de administrador, origen válido, JSON acotado, presupuesto de escrituras y revisión optimista. Una edición de otra pestaña provoca un conflicto explícito en vez de sobrescribirla. La API pública nunca devuelve el contenido de una campaña futura o desactivada.

El aviso es dentro de la web: aparece en visitas nuevas y se actualiza en páginas visibles abiertas, con consulta cada minuto. Puede cerrarse sin perder el beneficio en la página de planes. La preferencia de cierre pertenece al dispositivo y a esa campaña. No se envían correos, chats ni notificaciones externas.

## Navidad

El modo automático se aplica del 1 de diciembre al 6 de enero, con fechas de Argentina. El administrador puede activarlo o desactivarlo; cada usuario puede ocultar la decoración desde los planes o el menú de cuenta. Los detalles decorativos son estáticos y no modifican los colores de aciertos, fallos ni estadísticas.

## Verificación

Pruebas de precios, fechas, autorización, conflictos concurrentes, canjes y conservación de Pro permanente. Los recorridos de navegador incluyen planes en claro y oscuro en 1440, 390 y 320 px, gestión de promociones con respuestas simuladas, descuentos simultáneos, campañas futuras y opciones navideñas. Las vistas de administración simuladas se sirven únicamente por interceptación de Playwright: no agregan rutas a la aplicación ni omiten su autenticación real.
