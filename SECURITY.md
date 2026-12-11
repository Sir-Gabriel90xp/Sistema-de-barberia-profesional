# Seguridad y límites

Las políticas RLS filtran tickets, cobros y cotizaciones por relación con cada comercio. El directorio público oculta las cuentas de terceros. La dirección, el teléfono y el nombre publicados en cada perfil son públicos. Las suspensiones restringen operaciones en la base, sin revocar tokens de Auth.

Revisa las advertencias de Supabase sobre rutinas SECURITY DEFINER y la extensión btree_gist. Hay funciones públicas para disponibilidad y funciones autenticadas con validación interna. Las tablas privadas de eventos e invitaciones no permiten lectura del cliente. No concedas acceso anónimo a comprobantes para resolver errores 401.

Antes de una apertura masiva faltan revisión independiente, límites de frecuencia, validación de negocios, invitaciones de personal con aceptación, auditoría de cambios de privilegios, cierre de sesiones suspendidas y pruebas de restauración.
