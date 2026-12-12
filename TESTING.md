# Validación

Sigue README.md para instalar y ejecutar las pruebas. La prueba PostgreSQL usa una base vacía con dos clientes concurrentes y auth.uid local. Comprueba roles, solapamientos, inventario, caja, reserva de la última unidad, cotizaciones, suspensión, directorio anónimo e invitación tras confirmar el correo.

Playwright verifica navegación a 390 y 1440 px, rechazo de parámetros inválidos, selección de mundos a 375 px y manifiesto con iconos. El navegador de pruebas se puede especificar con CHROMIUM_PATH. La verificación contra Supabase se limita a consultas de lectura, configuración y permisos anónimos. Los datos de prueba se crean solo en PostgreSQL local.

Con las fichas temporales habilitadas, las pruebas recorren los nueve enlaces a 375 px, completan simulaciones sin solicitudes de escritura y verifican el total del carrito. También cubren el diálogo de municipio y los seis pasos de Mi negocio.

Las pruebas de transición comprueban avance del video, entrada, salida, reentrada inmediata, omisión, fin natural y regreso mediante el historial. También verifican que al abrir un enlace directo con movimiento reducido se evite la reproducción automática.

A 375 y 1440 px se comprueba la separación de Barbería y Belleza, la paleta en la ficha y la recuperación del tema al salir.

Al bloquear MP4 y WebM se verifica que el directorio siga disponible sin otra animación. Se comprueba que la salida y los toques repetidos no reproduzcan el clip, que se respete la espera de 10 segundos y que el video cubra la ventana en ambas orientaciones.

Se prueba la pulsación explícita en ambas orientaciones con movimiento reducido. Se verifican el archivo elegido, la orientación y dos fotogramas decodificados distintos separados por más de 750 ms.

En la ficha de Barbería se comprueba que la foto no tape las iniciales, el cursor cambie con dos pulsaciones, el filtro de barba funcione y el cursor normal vuelva al salir.

Se comprueba el texto de la marca, el brillo al pasar el puntero sin WebGL con 2 GB simulados y el regreso al directorio desde el logo.
