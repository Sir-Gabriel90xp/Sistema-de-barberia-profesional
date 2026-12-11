# CercaGo · 11 de diciembre de 2026

El punto de partida es 1b46427, preservado en backup/barbergo-v1. BarberGo tenía web, Expo, reservas, turnos, caja, inventario y dos migraciones. Faltaban la conexión a Supabase y la verificación de Auth en la nube. PostgreSQL local y tres pruebas Playwright pasaron antes de cambiar el código.

La transición mantiene los identificadores, comprobantes, operaciones, rutas y políticas de acceso. Añade primero la taxonomía y la administración, luego cotizaciones y comunidad, y al final la navegación adaptativa y el despliegue en vista previa.

## Implementación

Se creó un proyecto Supabase independiente con Auth, PostgreSQL y cinco migraciones. La API devolvió los ocho sectores, municipios y directorios. La consulta anónima de tickets recibió 401. Los negocios y las publicaciones se muestran únicamente si existen. El administrador puede gestionar roles, visibilidad comercial, planes, comisiones, sectores y municipios. La primera autorización depende de verificar un correo previamente invitado.

Las pruebas locales de PostgreSQL cubren las operaciones y la invitación de un solo uso. La web compiló y Expo exportó recursos para Android e iOS. Se corrigieron una referencia inválida en el trigger de acceso y la compresión de las categorías en móvil. El despliegue utiliza la infraestructura existente de BarberGo.

La PWA ofrece instalación mediante manifiesto y una página sin conexión. Falta confirmar la instalación en teléfonos. La sesión y el enlace de correo del primer administrador aún requieren validación. Las exportaciones móviles no son instaladores. Los módulos y límites pendientes se detallan en ROADMAP.md y SECURITY.md.

## Pedidos con recogida y reparto manual

La quinta migración añade checkout, configuración de cobertura y seguimiento. La web guarda solo identificadores y cantidades del carrito en la sesión de la pestaña. Un pedido corresponde a un negocio. La entrega es opcional, con tarifa fija configurada por el propietario. El cliente confirma la cobertura y paga al recibir. La agenda y los pedidos unitarios de Expo mantienen sus contratos previos.

Las pruebas locales verifican reintentos concurrentes, inventario, privacidad de direcciones, cobros, recogida y entrega. Las pruebas en navegador usan un catálogo de prueba interceptado únicamente en Playwright. Falta validar una entrega entre cuentas humanas. Siguientes tareas: pedidos múltiples en Expo, asignación de repartidores y tratamiento de entregas fallidas.
