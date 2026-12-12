# CercaGo · 11 de diciembre de 2026

El punto de partida es 1b46427, preservado en backup/barbergo-v1. BarberGo tenía web, Expo, reservas, turnos, caja, inventario y dos migraciones. Faltaban la conexión a Supabase y la verificación de Auth en la nube. PostgreSQL local y tres pruebas Playwright pasaron antes de cambiar el código.

La transición mantiene los identificadores, comprobantes, operaciones, rutas y políticas de acceso. Añade primero la taxonomía y la administración, luego cotizaciones y comunidad, y al final la navegación adaptativa y el despliegue en vista previa.

## Implementación

Se creó un proyecto Supabase independiente con Auth, PostgreSQL y cuatro migraciones. La API devolvió los ocho sectores, municipios y directorios. La consulta anónima de tickets recibió 401. Los negocios y las publicaciones se muestran únicamente si existen. El administrador puede gestionar roles, visibilidad comercial, planes, comisiones, sectores y municipios. La primera autorización depende de verificar un correo previamente invitado.

Las pruebas locales de PostgreSQL cubren las operaciones y la invitación de un solo uso. La web compiló y Expo exportó recursos para Android e iOS. Se corrigieron una referencia inválida en el trigger de acceso y la compresión de las categorías en móvil. El despliegue utiliza la infraestructura existente de BarberGo.

La PWA ofrece instalación mediante manifiesto y una página sin conexión. Falta confirmar la instalación en teléfonos. La sesión y el enlace de correo del primer administrador aún requieren validación. Las exportaciones móviles no son instaladores. Los módulos y límites pendientes se detallan en ROADMAP.md y SECURITY.md.

## Transiciones adaptativas de CercaGo web

Los ocho sectores usan controles con su color, insignias y transiciones de entrada. El brillo de los títulos y el reflejo de los botones adaptan ShinyText y GlareHover de React Bits (ver REACT_BITS_LICENSE.md). La ciudad y el poste de BarberGo comparten un lienzo que pausa su renderizado fuera de pantalla. La franja del poste usa una sola geometría.

La vista ligera usa SVG y CSS sin cargar la escena 3D en pantallas pequeñas, dispositivos táctiles sin puntero preciso, ahorro de datos, menos de cuatro núcleos o memoria reportada inferior a 4 GB. La preferencia de movimiento reducido desactiva las animaciones.

Verificación local sin credenciales de Supabase: compilación de producción y siete pruebas Playwright en Chromium aprobadas. Se simuló una memoria declarada de 2 GB y se verificó la ausencia de lienzos en los ocho sectores. Se comprobó también la reutilización del lienzo en escritorio. Queda por medir el rendimiento en hardware físico de 2 GB.

## Portada animada por sector

La portada incorpora una ilustración animada para cada sector, insignias flotantes, títulos escalonados y un barrido del color seleccionado. En escritorio se mantiene la ciudad 3D en Todo y el poste en Barbería. En móvil las escenas usan SVG y CSS, sin depender de WebGL. El botón de pausa permite cambiar a la ilustración estática y el ajuste del sistema de movimiento reducido se respeta automáticamente.

Compilación de producción y ocho pruebas de Chromium, incluida una comprobación del movimiento de las capas de la hamburguesa después de la entrada, pausa y reanudación. La prueba de memoria declarada de 2 GB sigue siendo una simulación.

## Directorio fotográfico de CercaGo

Se sustituyó la portada 3D por un explorador con municipio y búsqueda en la cabecera, navegación inferior en móvil, ocho sectores y carruseles de especialidades. El tema predeterminado es claro. Las fotografías de categoría son ilustrativas y se sirven en WebP desde el proyecto (PHOTOS.md). El directorio toma los negocios y las valoraciones de los registros publicados. La selección de Barbería conserva BarberGo dentro de Belleza.

Compilación y ocho pruebas en Chromium aprobadas, incluyendo navegación con memoria declarada de 2 GB, fotos, búsqueda sin acentos, municipio persistente y carruseles. El entorno local no tiene credenciales de Supabase.

## Pruebas de La Casa del suager

Ocho fichas temporales en Bayaguana, una por sector, con accesos desde Explorar y Tienda. La dirección /?demo=food abre el restaurante. Los demás códigos son market, beauty, motor, home, shopping, fun y community. Los precios, las fotos y los horarios son ilustrativos. Las simulaciones solo viven en memoria y no crean cuentas, pedidos, reservas, pagos ni registros de inventario.

Para retirar todas las fichas y desactivar sus enlaces, compilar y desplegar con NEXT_PUBLIC_HIDE_DEMOS=true. Los datos están aislados en apps/web/app/demos.ts. No se requiere limpieza de PostgreSQL.

El selector de municipio puede sugerir un centro urbano próximo con permiso del navegador. Se calcula en el dispositivo y requiere confirmar el municipio. Mi negocio incluye la guía para empezar y conserva el alta autenticada.

## Transición de Barbería

Al entrar en Barbería o salir hacia otro apartado se reproduce el clip CercaGoBarber de tres segundos, sin audio. El centro del video se conserva en un recorte cuadrado para evitar bandas verticales en escritorio. Se sirve MP4 con alternativa WebM solo al activar la transición. Se puede omitir con el botón o Escape. No hay intervalo de espera entre reproducciones. Pasar del filtro de barberías a un local del mismo tipo mantiene el apartado activo. La preferencia del sistema de reducir movimiento desactiva la descarga.

## Barbería independiente

La web separa Barbería de Belleza en el directorio y el registro. Los datos siguen usando la categoría Barbería del sector original en Supabase. CercaGoBarber cambia la interfaz a blanco y negro y restaura el tema anterior al salir. La transición de tijeras se reproduce en ambos sentidos sin espera entre visitas.

Bayaguana incluye dos fichas de prueba separadas, ?demo=barber y ?demo=salon. El enlace anterior ?demo=beauty sigue abriendo la barbería.

## Transición al pulsar Barbería

Cada pulsación de la tarjeta inicia el corte, incluso si el sector sigue seleccionado. Las tijeras SVG aparecen mientras carga el video y completan la transición si falla la reproducción. Con movimiento reducido se muestra la marca fija durante medio segundo sin descargar video.

## Videos de Barbería para móvil y PC

El botón usa los dos clips en blanco y negro aportados por el usuario, en vertical u horizontal según la ventana. Se conserva el encuadre original y la duración de 3 segundos a 24 fps. Cada versión tiene MP4 y WebM sin audio a 720p. Las rutas antiguas siguen disponibles para clientes con la versión anterior. El toque explícito reproduce la transición incluso con movimiento reducido. Los enlaces automáticos respetan esa preferencia. La reproducción se puede omitir.

## Entrada única de Barbería

Solo se reproduce el clip de la orientación correspondiente al entrar. La salida y los toques en la tarjeta activa no reproducen nada. Al terminar u omitir se esperan 10 segundos dentro de la página antes de permitir otra reproducción. La navegación sigue disponible. Se eliminó la introducción SVG. El video cubre la ventana con recorte centrado.

## Interacciones de CercaGoBarber

El monograma queda por delante de la foto de portada. En Barbería el cursor nativo de tijeras se cierra por 160 ms con el botón principal y los controles responden al pasar y al pulsar. Se conserva el cursor de texto en campos de escritura. El icono del encabezado incorpora ElectricLogo de React Bits, limitado a equipos de escritorio en modo completo y con WebGL 2. La versión ligera mantiene el icono SVG.

## Contornos eléctricos de los logos

CercaGo, CercaGoBarber y los monogramas de los comercios usan ElectricLogo de React Bits. La máscara sigue la tipografía y los iconos reales. El efecto violeta se intensifica al pasar el puntero o pulsar. Se mantiene el contenido HTML original para navegación y lectura. El modo ligero usa sombras CSS y el modo de movimiento reducido evita WebGL.
