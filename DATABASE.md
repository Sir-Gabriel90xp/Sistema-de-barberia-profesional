# Datos

Aplica las migraciones por orden en una instancia nueva. En la instancia existente revisa primero el historial remoto porque el conector asigna versiones al aplicar cada migración.

1. core define shops, staff, items, tickets, favorites y reviews. La duración cero significa producto. La agenda usa intervalos con exclusión GiST.
2. operations añade caja, vistas de directorio y eventos privados.
3. city incorpora cuentas, sectores, municipios, planes, publicaciones y cotizaciones. Actualiza las vistas para usar los permisos del solicitante. Los comercios preexistentes conservan la especialidad Barbería.
4. invitation añade una invitación administrativa de un solo uso en el esquema privado. Solo un operador de confianza puede emitirla. El registro confirmado consume la invitación dentro de la misma transacción.

Usa un entorno desechable para ensayos. Para revertir la interfaz, usa la rama de respaldo. No reviertas la base eliminando columnas o tablas con actividad.

5. checkout añade shipping y amplía tickets con la cesta, la tarifa, los datos de entrega, el historial y la referencia única por comprador. La dirección y el teléfono se guardan en el comprobante privado. El cliente y el propietario pueden consultarlos. No existe acceso público para repartidores.
