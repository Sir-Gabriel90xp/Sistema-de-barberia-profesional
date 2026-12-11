# Validación

Sigue README.md para instalar y ejecutar las pruebas. La prueba PostgreSQL usa una base vacía con dos clientes concurrentes y auth.uid local. Comprueba roles, solapamientos, inventario, caja, reserva de la última unidad, cotizaciones, suspensión, directorio anónimo e invitación tras confirmar el correo.

Playwright verifica navegación a 390 y 1440 px, rechazo de parámetros inválidos, selección de mundos a 375 px y manifiesto con iconos. El navegador de pruebas se puede especificar con CHROMIUM_PATH. La verificación contra Supabase se limita a consultas de lectura, configuración y permisos anónimos. Los datos de prueba se crean solo en PostgreSQL local.

La prueba de carrito intercepta el catálogo en Playwright a 375 px, suma dos artículos, comprueba la tarifa, abre el acceso y recupera las cantidades tras recargar. Requiere la configuración pública de Supabase al compilar. Las pruebas SQL comprueban por separado reintentos simultáneos, permisos, totales y transiciones.
