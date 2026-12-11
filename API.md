# Contratos

GET /api/v1/availability requiere worker y service como UUID y day con formato YYYY-MM-DD. Responde con una lista de horas, 400 si hay parámetros inválidos, 503 si falta configuración o 502 si la consulta falla.

Las demás operaciones utilizan PostgREST y el JWT de la sesión. El cliente lee directory, professionals, items, worlds y places. En quotes inserta shop y details. El propietario responde con answer_quote(q, decision, price, reply) indicando Cotizada. El cliente puede pasar a Aceptada o Rechazada. Una cotización aceptada no crea automáticamente un cargo ni una reserva.

submit recibe service y opcionalmente worker, at_time, units e instructions. transition controla el estado del comprobante. collect registra efectivo una sola vez. replenish suma unidades. manage_shop cambia visibilidad y plan solo para administradores.
