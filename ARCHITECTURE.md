# Arquitectura

Next.js App Router sirve la web y la consulta de disponibilidad. TanStack Query separa la caché por usuario. La interfaz usa React, TypeScript, Tailwind, Lucide, Motion y React Three Fiber. El mapa urbano es un modelo decorativo. Las preferencias de movimiento y WebGL determinan si se carga. Expo Router comparte Auth y PostgreSQL a través de la API de Supabase.

El catálogo carga una lista inicial de sectores y la sustituye con worlds al recibir la respuesta. Una sola base sirve a todos los negocios. La relación shop vincula empleados, productos, cotizaciones, cobros y comprobantes. La mayoría de las reglas comerciales se aplica dentro de transacciones en la base.

Los datos personales no se almacenan en la caché del service worker. Sin red solo se muestra una página de reconexión.
