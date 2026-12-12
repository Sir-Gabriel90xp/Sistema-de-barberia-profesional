import { LogoEdge } from "./LogoEdge";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ShoppingBag,
  Minus,
  Plus,
  Search,
  Share2,
  CalendarDays,
  Menu,
  Check,
  MapPin,
} from "lucide-react";
import { normalize } from "./Browse";
import { demos, type Demo } from "./demos";
const price = (n: number) => "RD$ " + n.toLocaleString("es-DO");
export function StoreBanner({
  name,
  cover,
  back,
  children,
}: {
  name: string;
  cover: string;
  back: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <div
        className="store-photo"
        style={{ backgroundImage: "url(" + cover + ")" }}
      >
        <button onClick={back}>
          <ArrowLeft size={18} />
          Volver
        </button>
      </div>
      <div className="store-title">
        <div aria-hidden className="monogram">
          <LogoEdge identity={name} badge />
          {name
            .split(" ")
            .filter((s) => s.length > 2 && s.toLowerCase() !== "del")
            .map((s) => s[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || name[0]}
        </div>
        <div>
          <h1>{name}</h1>
          {children}
        </div>
      </div>
    </>
  );
}
type DemoNavigation = { openDemo: (code: string) => void };
function DemoLink({
  code,
  openDemo,
  children,
}: DemoNavigation & { code: string; children: ReactNode }) {
  return (
    <a
      href={"?demo=" + code}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0)
          return;
        e.preventDefault();
        openDemo(code);
      }}
    >
      {children}
    </a>
  );
}
export function Samples({ list, openDemo }: DemoNavigation & { list: Demo[] }) {
  return (
    <div className="samples">
      {list.map((d) => (
        <DemoLink key={d.code} code={d.code} openDemo={openDemo}>
          <div className="cover">
            <img alt="" src={"/catalog/" + d.cover + ".webp"} />
            <small>Prueba</small>
          </div>
          <strong>{d.name}</strong>
          <span>{d.specialty} · Bayaguana</span>
        </DemoLink>
      ))}
    </div>
  );
}
export function DemoStore({
  store,
  back,
  openDemo,
}: DemoNavigation & { store: Demo; back: () => void }) {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [cart, setCart] = useState<Record<number, number>>({}),
    [done, finish] = useState(false),
    [share, setShare] = useState("");
  const selected = store.lines
    .map((line, i) => ({ line, i, qty: cart[i] || 0 }))
    .filter((x) => x.qty > 0);
  const total = selected.reduce((a, x) => a + x.qty * x.line[3], 0);
  const categories = Array.from(new Set(store.lines.map((l) => l[0])));
  function change(index: number, by: number) {
    finish(false);
    setCart((prev) => ({
      ...prev,
      [index]: Math.max(0, Math.min(99, (prev[index] || 0) + by)),
    }));
  }
  const results = store.lines
    .map((line, i) => ({ line, i }))
    .filter(
      ({ line }) =>
        (!category || category === line[0]) &&
        normalize(line.slice(0, 3).join(" ")).includes(normalize(query)),
    );
  const order = store.reservation ? "Mi reserva" : "Mi pedido";
  const Icon = store.reservation ? CalendarDays : ShoppingBag;
  return (
    <section className="storefront">
      <StoreBanner
        name={store.name}
        cover={"/catalog/" + store.cover + ".webp"}
        back={back}
      >
        <p>{store.specialty} · Bayaguana</p>
        <small className="demo-tag">Comercio de prueba</small>
      </StoreBanner>
      <div className="row shop-tools">
        <label>
          <Search size={17} />
          <input
            type="search"
            placeholder="Buscar en este comercio"
            aria-label="Buscar en este comercio"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCategory("");
            }}
          />
        </label>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href);
              setShare("Enlace copiado");
            } catch {
              setShare(location.href);
            }
          }}
        >
          <Share2 size={16} /> {share || "Compartir"}
        </button>
      </div>
      <div className="kinds shop-tabs">
        {["", ...categories].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => {
              setQuery("");
              setCategory(c);
              document
                .getElementById("offerings")
                ?.scrollIntoView({ block: "start" });
            }}
          >
            {c || (
              <>
                <Menu size={14} /> Menú
              </>
            )}
          </button>
        ))}
      </div>
      <div className="order-layout">
        <div id="offerings">
          {!results.length && <p>Sin resultados. Prueba otra búsqueda.</p>}
          {categories.map((c) => {
            const group = results.filter((x) => x.line[0] === c);
            return group.length ? (
              <section key={c}>
                <h2>{c}</h2>
                <div className="dishes">
                  {group.map(({ line: [, name, detail, cost, img], i }) => (
                    <button
                      className="dish"
                      key={i}
                      aria-label={"Agregar " + name}
                      onClick={() => change(i, 1)}
                      disabled={cart[i] === 99}
                    >
                      <span>
                        {i === 0 && <small>Especial de la casa</small>}
                        <strong>{name}</strong>
                        <span>{detail}</span>
                        <b>{cost ? price(cost) : "Gratis"}</b>
                      </span>
                      <img
                        loading="lazy"
                        src={"/catalog/" + img + ".webp"}
                        alt=""
                      />
                      <i>{cart[i] || <Plus size={17} />}</i>
                    </button>
                  ))}
                </div>
              </section>
            ) : null;
          })}
        </div>
        <aside className="basket" id="basket">
          <h2>{order}</h2>
          {done ? (
            <div role="status">
              <Check />
              <b>Simulación completada</b>
              <p>No se hizo ningún cobro ni se envió una solicitud.</p>
              <button onClick={() => finish(false)}>Empezar de nuevo</button>
            </div>
          ) : !selected.length ? (
            <div className="basket-empty">
              <Icon size={48} />
              <b>
                {store.reservation
                  ? "Elige una actividad o servicio"
                  : "Tu pedido está vacío"}
              </b>
              <p>Selecciona una opción para agregarla.</p>
            </div>
          ) : (
            <>
              {selected.map(({ line, i, qty }) => (
                <div className="entry" key={i}>
                  <b>{line[1]}</b>
                  <div className="row">
                    <div>
                      <button
                        aria-label={"Quitar " + line[1]}
                        onClick={() => change(i, -1)}
                      >
                        <Minus size={15} />
                      </button>{" "}
                      {qty}{" "}
                      <button
                        disabled={qty === 99}
                        aria-label={"Sumar " + line[1]}
                        onClick={() => change(i, 1)}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    {price(qty * line[3])}
                  </div>
                </div>
              ))}
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  finish(true);
                  setCart({});
                }}
              >
                {store.reservation && (
                  <label>
                    Horario de prueba
                    <select required defaultValue="">
                      <option value="">Elige la hora</option>
                      {["10:00 a. m.", "2:00 p. m.", "5:00 p. m."].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="row">
                  <b>Total</b>
                  <b>{price(total)}</b>
                </div>
                <button className="primary">
                  Simular {store.reservation ? "reserva" : "pedido"}
                </button>
                <small>Prueba sin cobros ni envíos reales.</small>
                <button type="button" onClick={() => setCart({})}>
                  Vaciar
                </button>
              </form>
            </>
          )}
        </aside>
      </div>
      {!!selected.length && (
        <button
          className="cart-jump primary"
          onClick={() =>
            document
              .getElementById("basket")
              ?.scrollIntoView({ block: "center" })
          }
        >
          <Icon size={17} />
          {order} · {price(total)}
        </button>
      )}
      <footer>
        <b>La Casa del suager · Pruebas</b>
        {demos
          .filter((d) => d !== store)
          .map((d) => (
            <DemoLink key={d.code} code={d.code} openDemo={openDemo}>
              {d.specialty}
            </DemoLink>
          ))}
      </footer>
    </section>
  );
}
