import { db } from "./client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Globe,
  Utensils,
  Store,
  Scissors,
  Car,
  House,
  ShoppingBag,
  Ticket,
  Newspaper,
} from "lucide-react";
export const icons: Record<string, typeof Globe> = {
  all: Globe,
  food: Utensils,
  market: Store,
  beauty: Scissors,
  motor: Car,
  home: House,
  shopping: ShoppingBag,
  fun: Ticket,
  community: Newspaper,
};
export type World = {
  code: string;
  name: string;
  color: string;
  types: string[];
  rank: number;
  enabled: boolean;
};
export type Place = { name: string; province: string; enabled: boolean };
type Member = { id: string; role: string; enabled: boolean };
type Plan = { name: string; monthly: number; commission: number };
type Story = {
  id: string;
  city: string;
  kind: string;
  title: string;
  body: string;
  created: string;
};
type Quote = {
  id: string;
  shop: string;
  customer: string;
  details: string;
  status: string;
  amount: number;
  response: string;
};
type Business = {
  id: string;
  name: string;
  enabled: boolean;
  owner_id: string | null;
};
export function useRows<T>(table: string, uid: string, enabled = true) {
  return useQuery({
    queryKey: [table, uid],
    enabled: !!db && enabled,
    refetchInterval: 45000,
    queryFn: async () => {
      const r = await db!.from(table).select("*");
      if (r.error) throw r.error;
      return r.data as T[];
    },
  });
}
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >;
}
function useAction() {
  const qc = useQueryClient(),
    [message, set] = useState(""),
    [pending, busy] = useState(false);
  async function send(
    action: PromiseLike<{ error: { message: string } | null }>,
  ) {
    busy(true);
    set("");
    try {
      const r = await action;
      if (r.error) throw r.error;
      await qc.invalidateQueries();
      set("Guardado correctamente.");
    } catch (e) {
      set((e as Error).message);
    } finally {
      busy(false);
    }
  }
  return { send, pending, notice: message && <p role="status">{message}</p> };
}
export function Request({ shop }: { shop: string }) {
  const { send, pending, notice } = useAction();
  return (
    <details>
      <summary>Solicitar cotización</summary>
      <form
        onSubmit={(e) => {
          const f = values(e);
          void send(db!.from("quotes").insert({ shop, details: f.details }));
        }}
      >
        <textarea
          name="details"
          required
          minLength={5}
          maxLength={800}
          placeholder="Describe el trabajo y la fecha deseada"
        />
        <button disabled={pending}>Enviar solicitud</button>
      </form>
      {notice}
    </details>
  );
}
export function Quotes({
  shops,
  uid,
  shop,
}: {
  shops: Business[];
  uid: string;
  shop?: string;
}) {
  const q = useRows<Quote>("quotes", uid, !!uid);
  const { send, pending, notice } = useAction();
  const list = q.data?.filter((x) =>
    shop ? x.shop === shop : x.customer === uid,
  );
  if (!list?.length)
    return q.error ? <p>Error al consultar cotizaciones</p> : null;
  return (
    <section>
      <h3>Cotizaciones</h3>
      {notice}
      <div className="tiles">
        {list.map((x) => (
          <article key={x.id}>
            <small>
              {shops.find((s) => s.id === x.shop)?.name} · {x.status}
            </small>
            <p>{x.details}</p>
            {x.amount && (
              <p>
                RD$ {x.amount} · {x.response}
              </p>
            )}
            {shop && x.status === "Solicitada" && (
              <form
                onSubmit={(e) => {
                  const f = values(e);
                  void send(
                    db!.rpc("answer_quote", {
                      q: x.id,
                      decision: "Cotizada",
                      price: Number(f.price),
                      reply: f.reply,
                    }),
                  );
                }}
              >
                <input
                  required
                  name="price"
                  placeholder="RD$"
                  min=".01"
                  step=".01"
                  type="number"
                />
                <input name="reply" placeholder="Condiciones" maxLength={600} />
                <button disabled={pending}>Enviar precio</button>
              </form>
            )}
            {!shop &&
              x.status === "Cotizada" &&
              ["Aceptada", "Rechazada"].map((decision, i) => (
                <button
                  key={decision}
                  disabled={pending}
                  onClick={() =>
                    send(db!.rpc("answer_quote", { q: x.id, decision }))
                  }
                >
                  {i ? "Rechazar" : "Aceptar"}
                </button>
              ))}
          </article>
        ))}
      </div>
    </section>
  );
}
export function News({ city, uid }: { city: string; uid: string }) {
  const stories = useRows<Story>("bulletins", uid);
  const list = stories.data
    ?.filter((x) => !city || x.city === city)
    .sort((a, b) => b.created.localeCompare(a.created));
  return (
    <section>
      <h2>En tu comunidad</h2>
      {stories.error ? (
        <p>No se pudo consultar el boletín.</p>
      ) : list?.length === 0 ? (
        <p>Aún no hay publicaciones para este municipio.</p>
      ) : (
        list?.map((x) => (
          <article key={x.id}>
            <small>
              {x.city} · {x.kind} ·{" "}
              {new Date(x.created).toLocaleDateString("es-DO")}
            </small>
            <h3>{x.title}</h3>
            <p>{x.body}</p>
          </article>
        ))
      )}
    </section>
  );
}
function Control({
  shop,
  plans,
  uid,
}: {
  shop: Business;
  plans: Plan[];
  uid: string;
}) {
  const { send, notice, pending } = useAction();
  const current = useQuery({
    queryKey: ["plan", shop.id, uid],
    queryFn: async () => {
      const r = await db!.rpc("shop_plan", { business: shop.id });
      if (r.error) throw r.error;
      return r.data as string;
    },
  });
  return (
    <article>
      <h3>{shop.name}</h3>
      {current.data && (
        <form
          onSubmit={(e) => {
            const f = values(e);
            void send(
              db!.rpc("manage_shop", {
                business: shop.id,
                tariff: f.plan,
                availability: !!f.enabled,
              }),
            );
          }}
        >
          <select name="plan" defaultValue={current.data}>
            {plans.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
          <label>
            Visible
            <input
              type="checkbox"
              name="enabled"
              defaultChecked={shop.enabled}
            />
          </label>
          <button disabled={pending}>Actualizar negocio</button>
        </form>
      )}
      {notice}
    </article>
  );
}
export function Admin({
  uid,
  shops,
  worlds,
  places,
}: {
  uid: string;
  shops: Business[];
  worlds: World[];
  places: Place[];
}) {
  const members = useRows<Member>("accounts", uid, !!uid);
  const role = members.data?.find((x) => x.id === uid && x.enabled)?.role;
  const plans = useRows<Plan>("plans", uid, role === "admin");
  const { send, pending, notice } = useAction();
  if (!["admin", "editor"].includes(role || "")) return null;
  return (
    <details>
      <summary>Administración de CercaGo</summary>
      {notice}
      <details>
        <summary>Publicar en Comunidad</summary>
        <form
          className="stack"
          onSubmit={(e) => send(db!.from("bulletins").insert(values(e)))}
        >
          <select name="city">
            {places.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </select>
          <input required name="kind" placeholder="Tipo de publicación" />
          <input required name="title" placeholder="Título" />
          <textarea required name="body" placeholder="Contenido verificado" />
          <button disabled={pending}>Publicar</button>
        </form>
      </details>
      {role === "admin" && (
        <>
          <details>
            <summary>Usuarios</summary>
            {members.data
              ?.filter((x) => x.id !== uid)
              .map((x) => (
                <form
                  key={x.id}
                  onSubmit={(e) => {
                    const f = values(e);
                    void send(
                      db!
                        .from("accounts")
                        .update({ role: f.role, enabled: !!f.enabled })
                        .eq("id", x.id),
                    );
                  }}
                >
                  <p>{x.id}</p>
                  <select name="role" defaultValue={x.role}>
                    <option value="member">Usuario</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Administrador</option>
                  </select>
                  <label>
                    Activo
                    <input
                      type="checkbox"
                      name="enabled"
                      defaultChecked={x.enabled}
                    />
                  </label>
                  <button disabled={pending}>Guardar permisos</button>
                </form>
              ))}
          </details>
          <details>
            <summary>Negocios</summary>
            {shops.map((s) => (
              <Control key={s.id} uid={uid} shop={s} plans={plans.data || []} />
            ))}
          </details>
          <details>
            <summary>Categorías y especialidades</summary>
            {[...worlds, null].map((w) => (
              <form
                className="stack"
                key={w?.code || "new"}
                onSubmit={(e) => {
                  const f = values(e);
                  void send(
                    db!.from("worlds").upsert({
                      ...f,
                      enabled: !!f.enabled,
                      types: f.types
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    }),
                  );
                }}
              >
                <input
                  name="code"
                  required
                  placeholder="Código (letras minúsculas)"
                  readOnly={!!w}
                  defaultValue={w?.code}
                />
                <input
                  name="name"
                  required
                  placeholder="Nombre"
                  defaultValue={w?.name}
                />
                <input
                  name="types"
                  required
                  placeholder="Especialidades separadas por coma"
                  defaultValue={w?.types.join(", ")}
                />
                <label>
                  Orden
                  <input
                    name="rank"
                    type="number"
                    defaultValue={w?.rank ?? 100}
                  />
                </label>
                <label>
                  Color hexadecimal
                  <input
                    required
                    name="color"
                    defaultValue={w?.color || "#B8F64A"}
                  />
                </label>
                <label>
                  Visible
                  <input
                    name="enabled"
                    type="checkbox"
                    defaultChecked={w?.enabled ?? true}
                  />
                </label>
                <button disabled={pending}>
                  {w ? "Guardar" : "Crear categoría"}
                </button>
              </form>
            ))}
          </details>
          <details>
            <summary>Territorios</summary>
            {[...places, null].map((p) => (
              <form
                key={p?.name || "new"}
                onSubmit={(e) => {
                  const f = values(e);
                  void send(
                    db!.from("places").upsert({ ...f, enabled: !!f.enabled }),
                  );
                }}
              >
                <input
                  name="name"
                  required
                  placeholder="Municipio"
                  readOnly={!!p}
                  defaultValue={p?.name}
                />
                <input
                  required
                  name="province"
                  placeholder="Provincia"
                  defaultValue={p?.province}
                />
                <label>
                  Activo
                  <input
                    name="enabled"
                    type="checkbox"
                    defaultChecked={p?.enabled ?? true}
                  />
                </label>
                <button disabled={pending}>Guardar territorio</button>
              </form>
            ))}
          </details>
          <details>
            <summary>Planes y comisiones</summary>
            <p>Configuración comercial sin cobros automáticos.</p>
            {[...(plans.data || []), null].map((p) => (
              <form
                key={p?.name || "new"}
                onSubmit={(e) => send(db!.from("plans").upsert(values(e)))}
              >
                <input
                  name="name"
                  required
                  placeholder="Plan"
                  readOnly={!!p}
                  defaultValue={p?.name}
                />
                <label>
                  Mensualidad RD$
                  <input
                    type="number"
                    min="0"
                    step=".01"
                    name="monthly"
                    required
                    defaultValue={p?.monthly}
                  />
                </label>
                <label>
                  Comisión %
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step=".01"
                    name="commission"
                    required
                    defaultValue={p?.commission}
                  />
                </label>
                <button disabled={pending}>Guardar plan</button>
              </form>
            ))}
          </details>
        </>
      )}
    </details>
  );
}
