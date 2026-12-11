import { db } from "../../../client";
import { z } from "zod";
export async function GET(req: Request) {
  const args = z
    .object({ worker: z.uuid(), service: z.uuid(), day: z.iso.date() })
    .safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!args.success)
    return Response.json({ error: "Parámetros inválidos" }, { status: 400 });
  if (!db)
    return Response.json({ error: "Servicio sin configurar" }, { status: 503 });
  const { data, error } = await db.rpc("slots", args.data);
  return error
    ? Response.json({ error: "Consulta fallida" }, { status: 502 })
    : Response.json(data, { headers: { "Cache-Control": "no-store" } });
}
