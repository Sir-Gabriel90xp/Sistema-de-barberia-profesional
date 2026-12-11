import { useState, useRef, useEffect } from "react";
import { ShoppingBag, Truck, Store, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { db } from "./client";
import { useRows } from "./Local";
type Product = {
  id: string;
  name: string;
  shop: string;
  stock: number;
  price: number;
};
type Line = { id: string; qty: number };
type Rate = { shop: string; enabled: boolean; fee: number; zone: string };
type Shop = { id: string; name: string; address: string; city: string };
type Basket = { shop: string; lines: Line[]; reference: string };
export type OrderDetails = {
  basket: (Line & { name: string; price: number })[] | null;
  destination: string | null;
  contact: string | null;
  freight: number;
  timeline: { at: string; status: string }[];
};
const money = (n: number) =>
  "RD$ " + n.toLocaleString("es-DO", { maximumFractionDigits: 2 });
export function ShippingSettings({ shop, uid }: { shop: string; uid: string }) {
  const rates = useRows<Rate>("shipping", uid);
  const rate = rates.data?.find((r) => r.shop === shop);
  const [message, set] = useState("");
  if (!rates.data) return null;
  return (
    <details>
      <summary>
        Entrega a domicilio · {rate?.enabled ? "Activa" : "Inactiva"}
      </summary>
      <form
        className="stack"
        key={JSON.stringify(rate)}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const r = await db!
            .from("shipping")
            .upsert({
              shop,
              enabled: f.has("enabled"),
              fee: Number(f.get("fee")),
              zone: f.get("zone"),
            });
          set(r.error?.message || "Preferencias de entrega guardadas");
          await rates.refetch();
        }}
      >
        <p>
          Tu negocio se encarga del reparto. La tarifa se suma una vez por
          pedido.
        </p>
        <label>
          Zona de cobertura
          <input
            name="zone"
            required
            minLength={2}
            maxLength={180}
            defaultValue={rate?.zone}
          />
        </label>
        <label>
          Tarifa en RD$
          <input
            type="number"
            min="0"
            step=".01"
            name="fee"
            max="100000"
            required
            defaultValue={rate?.fee ?? 0}
          />
        </label>
        <label className="row">
          <input
            style={{ width: "auto" }}
            name="enabled"
            type="checkbox"
            defaultChecked={rate?.enabled}
          />{" "}
          Ofrecer entrega a domicilio
        </label>
        <button>Guardar entrega</button>
      </form>
      <p role="status">{message}</p>
    </details>
  );
}
export function Receipt({ ticket: t }: { ticket: OrderDetails }) {
  return (
    <>
      <ul>
        {t.basket?.map((l) => (
          <li key={l.id} className="subtotal">
            <span>
              {l.qty} × {l.name}
            </span>
            <b>{money(l.qty * l.price)}</b>
          </li>
        ))}
      </ul>
      {t.destination ? (
        <p>
          Entrega · {money(t.freight)}
          <br />
          {t.destination}
          <br />
          <a href={"tel:" + t.contact}>{t.contact}</a>
        </p>
      ) : (
        <p>Recogida en el local</p>
      )}
      <ol className="history">
        {t.timeline.map((x) => (
          <li key={x.status}>
            {x.status} ·{" "}
            {new Date(x.at).toLocaleString("es-DO", {
              timeZone: "America/Santo_Domingo",
              dateStyle: "short",
              timeStyle: "short",
            })}
          </li>
        ))}
      </ol>
    </>
  );
}
export function useCart(
  uid: string,
  items: Product[],
  shops: Shop[],
  login: () => void,
  done: () => void,
) {
  const [cart, setCart] = useState<Basket | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [delivery, deliver] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    qc = useQueryClient();
  const rates = useRows<Rate>("shipping", uid);
  const rate = rates.data?.find((r) => r.shop === cart?.shop && r.enabled);
  const shop = shops.find((s) => s.id === cart?.shop);
  const lines =
    cart?.lines.map((l) => ({
      ...l,
      item: items.find((i) => i.id === l.id),
    })) || [];
  const units = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal =
    lines.reduce(
      (a, l) => a + l.qty * Math.round((l.item?.price || 0) * 100),
      0,
    ) / 100;
  const total =
    Math.round((subtotal + (delivery && rate ? Number(rate.fee) : 0)) * 100) /
    100;
  const [loaded, ready] = useState(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("cercago.basket");
      if (raw) setCart(JSON.parse(raw));
    } catch {}
    ready(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    if (cart) sessionStorage.setItem("cercago.basket", JSON.stringify(cart));
    else sessionStorage.removeItem("cercago.basket");
  }, [cart, loaded]);
  useEffect(() => {
    if (!rate) deliver(false);
  }, [rate]);
  function change(item: Product, qty: number) {
    if (busy) return;
    const same = cart?.shop === item.shop;
    if (
      cart &&
      !same &&
      !confirm(
        "Tienes productos de otro negocio. ¿Vaciar el carrito para cambiar de local?",
      )
    )
      return;
    const updated = same ? cart.lines.filter((l) => l.id !== item.id) : [];
    if (qty > 0) updated.push({ id: item.id, qty });
    if (updated.length > 40 || qty > Math.min(99, item.stock)) {
      setMessage(
        "Revisa las cantidades. El límite es de 40 productos diferentes y 99 unidades por producto.",
      );
      dialog.current?.showModal();
      return;
    }
    setMessage("");
    if (!same) deliver(false);
    setCart(
      updated.length
        ? { lines: updated, shop: item.shop, reference: crypto.randomUUID() }
        : null,
    );
  }
  function add(i: Product, n = 1) {
    change(i, (lines.find((l) => l.id === i.id)?.qty || 0) + n);
    dialog.current?.showModal();
  }
  const trigger = (
    <button
      className="bag"
      aria-label={"Carrito, " + units + " unidades"}
      onClick={() => dialog.current?.showModal()}
    >
      <ShoppingBag size={17} />
      {units}
    </button>
  );
  const panel = (
    <dialog className="basket" ref={dialog} aria-label="Tu carrito">
      <div className="subtotal">
        <h3>Tu carrito · {units}</h3>
        <button disabled={busy} onClick={() => dialog.current?.close()}>
          Cerrar
        </button>
      </div>
      {!cart ? (
        <p>Agrega productos de la tienda para hacer un pedido.</p>
      ) : (
        <>
          <p>
            {shop?.name} · {shop?.city}
          </p>
          {lines.map(({ item, qty, id }) =>
            item ? (
              <div className="line" key={id}>
                <div>
                  <b>{item.name}</b>
                  <p>{money(item.price)} por unidad</p>
                </div>
                <div className="row">
                  <button
                    disabled={busy}
                    aria-label={"Quitar una unidad de " + item.name}
                    onClick={() => change(item, qty - 1)}
                  >
                    {qty === 1 ? <Trash2 size={15} /> : "−"}
                  </button>
                  {qty}
                  <button
                    disabled={busy || qty >= Math.min(item.stock, 99)}
                    aria-label={"Agregar una unidad de " + item.name}
                    onClick={() => change(item, qty + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ) : (
              <p key={id}>Producto no disponible</p>
            ),
          )}
          <button
            disabled={busy}
            onClick={() => {
              setCart(null);
              setMessage("");
            }}
          >
            Vaciar carrito
          </button>
          <form
            className="stack"
            key={cart.shop}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!uid) {
                dialog.current?.close();
                login();
                return;
              }
              if (!db || busy) return;
              const f = new FormData(e.currentTarget);
              setBusy(true);
              try {
                const r = await db.rpc("checkout", {
                  business: cart.shop,
                  cart: cart.lines,
                  expected: total,
                  reference: cart.reference,
                  address: delivery ? f.get("address") : null,
                  phone: delivery
                    ? String(f.get("phone")).replace(/[ ()-]/g, "")
                    : null,
                });
                if (r.error) throw r.error;
                setCart(null);
                deliver(false);
                setMessage("");
                dialog.current?.close();
                done();
              } catch (err) {
                setMessage((err as Error).message);
              } finally {
                setBusy(false);
                void qc.invalidateQueries();
              }
            }}
          >
            <div className="row">
              <button
                type="button"
                className={!delivery ? "primary" : ""}
                onClick={() => deliver(false)}
              >
                <Store className="inline" size={17} /> Recoger
              </button>
              {rate && (
                <button
                  type="button"
                  className={delivery ? "primary" : ""}
                  onClick={() => deliver(true)}
                >
                  <Truck className="inline" size={17} /> A domicilio
                </button>
              )}
            </div>
            {delivery && rate ? (
              <>
                <p>Zona de reparto · {rate.zone}</p>
                {uid && (
                  <>
                    <label>
                      Dirección y referencia
                      <input
                        required
                        name="address"
                        minLength={8}
                        maxLength={300}
                        autoComplete="street-address"
                      />
                    </label>
                    <label>
                      Teléfono
                      <input
                        name="phone"
                        required
                        type="tel"
                        placeholder="8095551234"
                        autoComplete="tel"
                      />
                    </label>
                    <label className="row">
                      <input
                        required
                        type="checkbox"
                        style={{ width: "auto" }}
                      />{" "}
                      Estoy dentro de la zona de reparto
                    </label>
                  </>
                )}
              </>
            ) : (
              <p>
                Recoge en {shop?.address}, {shop?.city}.
              </p>
            )}
            <div className="subtotal">
              Productos <b>{money(subtotal)}</b>
            </div>
            {delivery && rate && (
              <div className="subtotal">
                Envío <b>{money(rate.fee)}</b>
              </div>
            )}
            <h3 className="subtotal">
              Total <strong>{money(total)}</strong>
            </h3>
            <p>Pago en efectivo al recibir el pedido.</p>
            {lines.some((l) => !l.item || l.qty > l.item.stock) && (
              <p role="alert">
                Hay productos sin existencias suficientes. Ajusta tu carrito.
              </p>
            )}
            <button
              className="primary"
              disabled={
                busy ||
                !shop ||
                lines.some((l) => !l.item || l.qty > l.item.stock)
              }
            >
              {busy
                ? "Procesando…"
                : uid
                  ? "Confirmar pedido"
                  : "Entrar para continuar"}
            </button>
          </form>
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </dialog>
  );
  return { add, trigger, panel, clear: () => setCart(null) };
}
