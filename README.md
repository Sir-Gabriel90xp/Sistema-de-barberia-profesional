# CercaGo

Tu ciudad. Tu mundo. Una sola aplicación.

Plataforma multisectorial para Bayaguana y otros municipios dominicanos. En Explorar, elige Belleza y después Barbería para acceder a BarberGo. La tienda comparte catálogo con los negocios y el pago es presencial. El panel de administración se encuentra en Mi negocio y requiere una cuenta autorizada.

Consulta [el estado del proyecto](PROJECT_STATUS.md), [la guía de despliegue](DEPLOYMENT.md) y [los límites de seguridad](SECURITY.md) antes de operar con clientes.

## Instalación

Requiere Node 24, pnpm 10.34.10, Docker y Supabase CLI para el stack local. Desde la raíz del repositorio ejecuta

```sh
pnpm install --frozen-lockfile
supabase start
supabase status
```

Copia apps/web/.env.example a apps/web/.env.local y apps/mobile/.env.example a apps/mobile/.env.local. En ambos archivos usa la URL de API y la clave pública anon o publishable de tu instancia. En un teléfono físico usa una dirección accesible desde el dispositivo. Nunca incluyas la clave service_role. Reinicia ambos procesos después de cambiar la configuración.

```sh
pnpm --filter web dev
# En otra terminal
pnpm --filter mobile start
```

Abre http://localhost:3000. En desarrollo local consulta los mensajes de confirmación en la bandeja indicada por supabase status. Para móvil usa una compilación de desarrollo compatible con Expo SDK 54. Expo export genera recursos JS, no un instalador.

## Recorrido de validación

1. Registra dos cuentas y confirma los correos. Usa sesiones independientes.
2. En Mi negocio registra una barbería y agrega tu identificador como profesional. Ajusta la semana (0 domingo a 6 sábado) y el horario local.
3. Crea un servicio con duración positiva. Registra un producto con duración cero e inventario inicial.
4. Desde la otra cuenta busca el municipio, selecciona un servicio y reserva una hora disponible en los próximos 90 días. Consulta Mi actividad o toma un turno general.
5. Inicia y completa el servicio desde el negocio. Registra el efectivo únicamente cuando lo recibas. El cliente puede dejar una reseña al completar la operación.
6. Haz un pedido en Tienda, revisa el inventario, cancela el pedido confirmado y comprueba la reposición.

## Arquitectura y restricciones

- apps/web usa Next.js App Router, TypeScript estricto, React, Tailwind, Motion, TanStack Query y un poste de barbería con Three.js y React Three Fiber. El modelo se carga si hay WebGL2, recursos suficientes y movimiento permitido.
- apps/mobile usa Expo Router, React Native y SecureStore. Incluye acceso, directorio, horarios, reservas, turnos, pedidos unitarios y actividad. No tiene la administración de la web.
- Supabase Auth autentica a los usuarios. PostgreSQL aplica RLS por establecimiento, propietario, profesional asignado o cliente. Los directorios ocultan los UUID de otras cuentas. El propietario agrega al equipo mediante UUID. Antes del lanzamiento se requiere consentimiento por invitación.
- GET /api/v1/availability recibe worker y service como UUID y day como YYYY-MM-DD. Devuelve horas disponibles. Las escrituras pasan por Supabase bajo la identidad del usuario. Las funciones submit, transition, collect y replenish comprueban permisos o reglas de negocio dentro de la transacción.
- Las citas ocupan intervalos semiabiertos con exclusión GiST por profesional. El horario se calcula en America/Santo_Domingo con pasos de 15 minutos. Los turnos generales no bloquean agenda. El stock se descuenta con una actualización condicional. Los cobros manuales son únicos por comprobante. No hay procesamiento de tarjetas.
- Realtime invalida la actividad y hay consultas periódicas de respaldo. private.events registra eventos en la misma transacción. Aún no hay un consumidor de notificaciones.
- El catálogo y los totales del panel dependen del límite de filas de la API. Se requieren paginación y agregados en servidor antes de operar a escala.

## Pruebas

La prueba SQL requiere una instancia PostgreSQL desechable local, vacía, con btree_gist disponible y privilegios de creación. Crea roles y una implementación de auth.uid exclusiva del entorno de pruebas. No la ejecutes contra Supabase. Define TEST_DATABASE_URL con la URL local de esa instancia.

```sh
node tests/db.mjs
pnpm --filter mobile exec tsc --noEmit
pnpm --filter web build
pnpm exec playwright install chromium
pnpm exec playwright test
pnpm --filter mobile exec expo export --platform android
pnpm --filter mobile exec expo export --platform ios
```

Los controles SQL incluyen dos conexiones simultáneas, horarios superpuestos, permisos, cobro duplicado, cola y última unidad. Las pruebas de navegador cubren navegación en 390 y 1440 px y rechazo de parámetros incorrectos. No comprueban el envío de correo, la sesión de Supabase real ni pagos electrónicos.

## Despliegue

Para un entorno nuevo usa un proyecto de Supabase independiente. Revisa las cuatro migraciones y ejecuta supabase link --project-ref ID y supabase db push en el proyecto nuevo. Configura Site URL y las URL de retorno en Auth. En Vercel selecciona apps/web como raíz, habilita los archivos externos del monorepositorio y define NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY antes de volver a desplegar. Verifica el recorrido anterior en staging. Mantén main estable y usa ramas feature/ o fix/ con revisión por pull request.

## Trabajo pendiente

1. Completar recuperación de contraseña, invitaciones, permisos detallados, almacenamiento de imágenes, protección contra abuso, auditoría y pruebas con Auth real. Revisar dependencias pares de React DOM en Expo.
2. Extender agenda con sucursales, bloqueos, múltiples servicios, reprogramación, QR, política de cancelaciones y asignación de turnos. Añadir idempotencia a pedidos y conciliar cobros.
3. Implementar CRM, contabilidad, POS completo, comisiones, reportes, carrito multivendedor, logística y devoluciones.
4. Desarrollar domicilio, comunidad, IA, fidelización, suscripciones, auditoría de la administración global y expansión territorial. Configurar mapas, pagos, WhatsApp, n8n, correo transaccional y push cuando se seleccionen proveedores y existan credenciales. Estos servicios todavía requieren código.
5. Validar instalación de la PWA en dispositivos, paridad móvil, pruebas en dispositivos, accesibilidad, carga, Selenium, monitoreo, copias de seguridad y revisión de seguridad antes de producción.
