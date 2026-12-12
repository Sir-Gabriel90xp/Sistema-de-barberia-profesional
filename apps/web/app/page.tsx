"use client";
import { LogoEdge } from "./LogoEdge";
import { BarberClicks } from "./BarberInteraction";
import { BarberTransition } from "./BarberTransition";
import { demos } from "./demos";
import { DemoStore, Samples, StoreBanner } from "./Storefront";
import { Partners, LocationPicker } from "./Partners";
import initialWorlds from "./worlds.json";
import { useState, useEffect, FormEvent } from "react";
import { Browse, normalize, photo } from "./Browse";
import {
  Search,
  Compass,
  ShoppingBag,
  Store,
  UserRound,
  ClipboardList,
  LayoutGrid,
  Star,
  SunMoon,
  MapPin,
  Scissors,
} from "lucide-react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  Admin,
  Request,
  Quotes,
  News,
  useRows,
  type World,
  type Place,
} from "./Local";
import { db } from "./client";
type Shop = {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  owner_id: string | null;
  world: string;
  specialty: string;
  description: string | null;
  enabled: boolean;
};
type Worker = {
  id: string;
  name: string;
  shop: string;
  account: string;
  opens: number;
  closes: number;
  days: number[];
};
type Item = {
  id: string;
  name: string;
  shop: string;
  price: number;
  minutes: number;
  stock: number;
};
type Ticket = {
  id: string;
  number: number;
  shop: string;
  item: string;
  customer: string;
  status: string;
  kind: string;
  amount: number;
  starts: string | null;
  note: string;
  qty: number;
};
type Review = { shop: string; ticket: string; stars: number; body: string };
const currency = (n: number) => "RD$ " + n.toLocaleString("es-DO");
const local = (s: string) =>
  new Date(s).toLocaleString("es-DO", {
    timeZone: "America/Santo_Domingo",
    dateStyle: "medium",
    timeStyle: "short",
  });
const today = () => new Date(Date.now() - 14400000).toISOString().slice(0, 10);
const tabs = ["Explorar", "Tienda", "Mi actividad", "Mi negocio"];
const qc = new QueryClient();
export default function Home() {
  return (
    <QueryClientProvider client={qc}>
      <App />
    </QueryClientProvider>
  );
}
async function records<T>(table: string) {
  if (!db) return [];
  const { data, error } = await db.from(table).select("*");
  if (error) throw error;
  return data as T[];
}
function Position({ receipt }: { receipt: string }) {
  const q = useQuery({
    queryKey: ["position", receipt],
    refetchInterval: 8000,
    queryFn: async () => {
      const r = await db!.rpc("position_in_line", { receipt });
      if (r.error) throw r.error;
      return r.data as number | null;
    },
  });
  return q.data ? <p>Posición en la fila · {q.data}</p> : null;
}
// Existing shops and receipts keep their database identifiers. Only the
// storefront and registration picker split the two destinations.
function sectorFor(code: string, specialty: string) {
  if (code === "beauty" && specialty === "Barbería") return "barber";
  return code;
}
function splitBeauty(w: World): World[] {
  if (w.code !== "beauty" || !w.types.includes("Barbería")) return [w];
  return [
    { ...w, types: w.types.filter((t) => t !== "Barbería") },
    { ...w, code: "barber", name: "Barbería", types: ["Barbería"] },
  ];
}
function App() {
  const [demoCode, preview] = useState("");
  const [inside, searchShop] = useState("");
  useEffect(() => {
    function syncDemo() {
      const params = new URLSearchParams(location.search);
      const code = params.get("demo");
      // Older shared links used the beauty code for the barber demo.
      preview(code === "beauty" ? "barber" : code || "");
    }
    syncDemo();
    window.addEventListener("popstate", syncDemo);
    return () => window.removeEventListener("popstate", syncDemo);
  }, []);
  const demo = demos.find((d) => d.code === demoCode);
  const [uid, user] = useState(""),
    [tab, go] = useState(0),
    [light, theme] = useState(true),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [search, find] = useState(""),
    [city, locate] = useState("Bayaguana"),
    [selected, choose] = useState(""),
    [service, pick] = useState(""),
    [worker, assign] = useState(""),
    [day, date] = useState(today()),
    [time, slot] = useState(""),
    [fav, filter] = useState(false);
  useEffect(() => {
    theme(localStorage.theme !== "dark");
    const auth = db?.auth.onAuthStateChange((_, s) => {
      user(s?.user.id || "");
    });
    return () => auth?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!db || !uid) return;
    const ch = db
      .channel("actividad")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tickets" },
        () => qc.invalidateQueries(),
      )
      .subscribe();
    return () => {
      void db?.removeChannel(ch);
    };
  }, [uid]);
  const ledger = useQuery({
    queryKey: ["ledger", uid],
    enabled: !!uid,
    queryFn: () =>
      records<{ ticket: string; amount: number; shop: string }>(
        "cash_receipts",
      ),
  });
  const [world, setWorld] = useState("all"),
    [type, setType] = useState(""),
    [newWorld, setNew] = useState("beauty");

  const worlds = useRows<World>("worlds", uid),
    places = useRows<Place>("places", uid);
  const active = (worlds.data ?? initialWorlds)
    .filter((w) => w.enabled)
    .sort((a, b) => a.rank - b.rank)
    .flatMap(splitBeauty);
  const current = active.find((w) => w.code === world);
  const barber = world === "barber";
  const [barberPress, setBarberPress] = useState(0);

  const cities = (places.data || []).filter((p) => p.enabled);
  useEffect(() => {
    if (localStorage.municipio !== undefined) locate(localStorage.municipio);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  const catalog = useQuery({
    queryKey: ["catalog", uid],
    refetchInterval: 30000,
    queryFn: async () =>
      Promise.all([
        records<Shop>("directory"),
        records<Worker>("professionals"),
        records<Item>("items"),
        records<Review>("reviews"),
        uid ? records<Ticket>("tickets") : [],
        uid ? records<{ shop: string }>("favorites") : [],
      ] as const),
  });
  const [shops, staff, items, reviews, tickets, favorites] = catalog.data ?? [
    [],
    [],
    [],
    [],
    [],
    [],
  ];
  const shop = shops.find((s) => s.id === selected),
    item = items.find((i) => i.id === service);
  const queue = useQuery({
    queryKey: ["queue", selected],
    enabled: !!shop,
    refetchInterval: 8000,
    queryFn: async () => {
      const res = await db!.rpc("queue_size", { s: selected });
      if (res.error) throw res.error;
      return Number(res.data);
    },
  });
  const slots = useQuery({
    queryKey: ["times", worker, service, day],
    enabled: !!(worker && service && day),
    refetchInterval: 15000,
    queryFn: async () => {
      const r = await fetch(
        "/api/v1/availability?" + new URLSearchParams({ worker, service, day }),
      );
      if (!r.ok) throw Error();
      return (await r.json()) as { slot: string }[];
    },
  });
  function openDemo(code: string) {
    const url = new URL(location.href);
    url.searchParams.set("demo", code);
    window.history.pushState(null, "", url);
    preview(code);
    window.scrollTo(0, 0);
  }
  function navigate(n: number) {
    if (demoCode) {
      preview("");
      const url = new URL(location.href);
      url.searchParams.delete("demo");
      history.replaceState(history.state, "", url);
    }
    searchShop("");
    go(n);
    choose("");
    pick("");
    assign("");
    slot("");
    say("");
    window.scrollTo(0, 0);
  }
  async function run(
    task: () => PromiseLike<{ error: { message: string } | null }>,
    success = "Cambios guardados",
  ) {
    if (!db) {
      say("Falta conectar Supabase para esta operación.");
      return;
    }
    wait(true);
    say("");
    try {
      const r = await task();
      if (r.error) throw r.error;
      await qc.invalidateQueries();
      say(success);
    } catch (e) {
      say((e as Error).message || "No se pudo completar la operación.");
    } finally {
      wait(false);
    }
  }
  function fields(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
  }
  function submit(id: string, opts: Record<string, unknown> = {}) {
    if (!uid) {
      navigate(4);
      return;
    }
    void run(async () => {
      const r = await db!.rpc("submit", { service: id, ...opts });
      if (!r.error) navigate(2);
      return r;
    }, "Confirmado. Pago en el establecimiento.");
  }
  const login = (
    <article style={{ maxWidth: 480, margin: "48px auto" }}>
      <h2>Tu cuenta</h2>
      <form
        onSubmit={(e) => {
          const signup =
            (e.nativeEvent as SubmitEvent).submitter?.id === "signup";
          const { email, password } = fields(e);
          void run(
            async () => {
              const r = signup
                ? await db!.auth.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: window.location.origin },
                  })
                : await db!.auth.signInWithPassword({ email, password });
              if (r.data.session) navigate(tab === 3 ? 3 : 0);
              return r;
            },
            signup
              ? "Revisa tu correo para confirmar el registro."
              : "Sesión iniciada",
          );
        }}
      >
        <label>
          Correo electrónico
          <input required type="email" name="email" />
        </label>
        <label>
          Contraseña
          <input required type="password" minLength={8} name="password" />
        </label>
        <button disabled={busy || !db} className="primary">
          Iniciar sesión
        </button>
        <button disabled={busy || !db} id="signup">
          Crear cuenta
        </button>
      </form>
    </article>
  );
  function activity(s?: string) {
    const list = tickets
      .filter((t) => (s ? t.shop === s : t.customer === uid))
      .sort((a, b) => b.number - a.number);
    return (
      <div className="tiles">
        {!list.length && <p>Todavía no hay movimientos.</p>}
        {list.map((t) => (
          <article key={t.id}>
            <small>
              {t.kind} #{t.number} · {t.status}
            </small>
            <h3>
              {items.find((i) => i.id === t.item)?.name} × {t.qty}
            </h3>
            <p>
              {shops.find((x) => x.id === t.shop)?.name} · {currency(t.amount)}
              <br />
              {t.starts && local(t.starts)} {t.note}
            </p>
            {!s && t.kind === "Turno" && t.status === "Confirmado" && (
              <Position receipt={t.id} />
            )}
            {s &&
              shops.find((x) => x.id === s)?.owner_id === uid &&
              t.status === "Completado" &&
              ledger.data &&
              (ledger.data.some((x) => x.ticket === t.id) ? (
                <p>Pagado en efectivo</p>
              ) : (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "¿Recibiste " + currency(t.amount) + " en efectivo?",
                      )
                    )
                      void run(() => db!.rpc("collect", { receipt: t.id }));
                  }}
                >
                  Registrar cobro
                </button>
              ))}
            <div className="row">
              {(t.status === "Confirmado"
                ? [...(s ? ["En curso"] : []), "Cancelado"]
                : s && t.status === "En curso"
                  ? ["Completado"]
                  : []
              ).map((target) => (
                <button
                  key={target}
                  disabled={busy}
                  onClick={() =>
                    run(() => db!.rpc("transition", { receipt: t.id, target }))
                  }
                >
                  {target === "Cancelado"
                    ? "Cancelar"
                    : target === "En curso"
                      ? "Iniciar"
                      : "Completar"}
                </button>
              ))}
            </div>
            {!s &&
              t.status === "Completado" &&
              !reviews.some((r) => r.ticket === t.id) && (
                <form
                  onSubmit={(e) => {
                    const f = fields(e);
                    void run(() =>
                      db!
                        .from("reviews")
                        .insert({ ...f, shop: t.shop, ticket: t.id }),
                    );
                  }}
                >
                  <label>
                    Estrellas
                    <input
                      name="stars"
                      type="number"
                      min="1"
                      max="5"
                      required
                    />
                  </label>
                  <input name="body" placeholder="Tu reseña" required />
                  <button>Publicar reseña</button>
                </form>
              )}
          </article>
        ))}
      </div>
    );
  }
  const visible = shops.filter(
    (s) =>
      s.enabled &&
      (!current || sectorFor(s.world, s.specialty) === world) &&
      (!type || s.specialty === type) &&
      (!fav || favorites.some((f) => f.shop === s.id)) &&
      (!city || s.city === city) &&
      normalize(
        [
          s.name,
          s.specialty,
          s.description,
          ...items.filter((i) => i.shop === s.id).map((i) => i.name),
        ].join(" "),
      ).includes(normalize(search)),
  );
  function selectSector(code: string, specialty = "") {
    if (code === "barber") setBarberPress((n) => n + 1);
    setWorld(code);
    setType(code === "barber" ? "" : specialty);
    find("");
    filter(false);
    requestAnimationFrame(() => {
      const tile = document.querySelector<HTMLElement>(
        ".worlds [aria-pressed=true]",
      );
      tile?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });
  }
  const browsing = tab < 2 && !shop && !demo;
  const samples = demos.filter(
    (d) =>
      !fav &&
      (!city || city === "Bayaguana") &&
      active.some((w) => w.code === (d.sector ?? d.code)) &&
      (!current || (d.sector ?? d.code) === world) &&
      (!type || d.specialty === type) &&
      normalize(
        [d.name, d.specialty, ...d.lines.map((l) => l[1])].join(" "),
      ).includes(normalize(search)),
  );
  const shopItems = items.filter(
    (i) => i.shop === selected && normalize(i.name).includes(normalize(inside)),
  );
  const all = !current && !fav;
  const products =
    tab === 1
      ? items.filter((i) => !i.minutes && visible.some((s) => s.id === i.shop))
      : [];
  const inBarber = demo
    ? demo.code === "barber"
    : shop
      ? sectorFor(shop.world, shop.specialty) === "barber"
      : tab < 2 && barber;
  return (
    <main className={light ? "light" : ""} data-barber={inBarber}>
      {inBarber && <BarberClicks />}
      <BarberTransition inside={inBarber} press={barberPress} />
      <header>
        <button
          className="logo"
          onClick={() => {
            selectSector("all");
            navigate(0);
          }}
        >
          <LogoEdge identity={inBarber ? "CercaGoBarber" : "CercaGo"} />
          {inBarber ? <Scissors /> : <MapPin />}
          Cerca<strong>Go</strong>
          {inBarber && <span>Barber</span>}
        </button>
        {browsing && (
          <>
            <LocationPicker city={city} cities={cities} choose={locate} />
            <form
              className="finder"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                document
                  .getElementById("results")
                  ?.scrollIntoView({ block: "start" });
              }}
            >
              <input
                aria-label="Buscar negocios, productos o servicios"
                type="search"
                placeholder="Buscar negocios, productos o servicios"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
              <button aria-label="Buscar">
                <Search size={19} />
              </button>
            </form>
          </>
        )}
        <div className="row">
          <button
            aria-label="Cambiar tema"
            onClick={() => {
              theme(!light);
              localStorage.theme = light ? "dark" : "light";
            }}
          >
            <SunMoon size={17} />
          </button>
          <button
            className="primary"
            onClick={() =>
              uid
                ? run(async () => {
                    const r = await db!.auth.signOut();
                    if (!r.error) {
                      qc.clear();
                      navigate(0);
                    }
                    return r;
                  }, "Sesión cerrada")
                : navigate(4)
            }
          >
            <UserRound size={19} />
            {uid ? "Salir" : "Entrar"}
          </button>
        </div>
      </header>
      <nav>
        {tabs.map((t, j) => (
          <button
            key={t}
            className={tab === j ? "active" : ""}
            onClick={() => {
              if (j === 0) selectSector("all");
              navigate(j);
            }}
          >
            {
              [
                <Compass key="e" />,
                <ShoppingBag key="t" />,
                <ClipboardList key="a" />,
                <Store key="b" />,
              ][j]
            }
            {t}
          </button>
        ))}
      </nav>
      {browsing && (
        <>
          <div className="worlds" role="group" aria-label="Mundos comerciales">
            {[{ code: "all", name: "Todo" }, ...active].map((w) => {
              return (
                <button
                  key={w.code}
                  aria-pressed={world === w.code}
                  onClick={() => selectSector(w.code)}
                >
                  {w.code === "all" ? (
                    <span className="gridIcon">
                      <LayoutGrid size={36} />
                    </span>
                  ) : (
                    <img
                      alt=""
                      src={photo("", w.code)}
                      width={144}
                      height={90}
                    />
                  )}
                  {w.name}
                </button>
              );
            })}
          </div>
          {current && !barber && (
            <div className="kinds" key={world}>
              <button aria-pressed={!type} onClick={() => setType("")}>
                Todos
              </button>
              {current.types.map((t) => (
                <button
                  key={t}
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          {worlds.error && (
            <p>
              No se pudo consultar la lista de categorías.{" "}
              <button onClick={() => worlds.refetch()}>Reintentar</button>
            </p>
          )}
        </>
      )}
      {msg && (
        <aside role="status" className="sticky top-2 z-10">
          {msg} <button onClick={() => say("")}>Cerrar</button>
        </aside>
      )}
      {!demo && !db && (
        <aside>
          El servicio de reservas está sin conexión. Falta configurar Supabase.
        </aside>
      )}
      {!demo && catalog.isError && (
        <aside>
          No se pudo cargar el catálogo.{" "}
          <button onClick={() => catalog.refetch()}>Reintentar</button>
        </aside>
      )}
      {!demo && catalog.isLoading && <p>Cargando catálogo…</p>}
      {demo ? (
        <DemoStore
          openDemo={openDemo}
          key={demo.code}
          store={demo}
          back={() => navigate(0)}
        />
      ) : tab === 3 && !uid ? (
        <Partners>{login}</Partners>
      ) : tab >= 2 && !uid ? (
        login
      ) : tab === 0 && !shop ? (
        <section id="results" key={world + type}>
          {world === "community" && <News uid={uid} city={city} />}
          <div className="row">
            <h1>
              {search.trim()
                ? "Resultados para “" + search.trim() + "”"
                : fav
                  ? "Mis favoritos"
                  : barber
                    ? "Barberías"
                    : type || current?.name || "Explora"}
              {city && " en " + city}
            </h1>
            {uid && (
              <button onClick={() => filter(!fav)}>
                {fav ? "Ver todos" : "Favoritos"}
              </button>
            )}
          </div>
          {all && search.trim() && (
            <Browse active={active} query={search} select={selectSector} />
          )}
          {!!visible.length && (
            <div className="directory">
              {visible.map((s) => {
                const scores = reviews.filter((r) => r.shop === s.id);
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      choose(s.id);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <div className="cover">
                      <img
                        src={photo(s.specialty, s.world)}
                        alt=""
                        loading="lazy"
                      />
                    </div>
                    <span>
                      {s.name}
                      {scores.length > 0 && (
                        <b>
                          <Star size={14} fill="currentColor" />
                          {(
                            scores.reduce((a, r) => a + r.stars, 0) /
                            scores.length
                          ).toFixed(1)}
                        </b>
                      )}
                    </span>
                    <p>
                      {s.specialty} · {s.city}
                    </p>
                    <p>{s.address}</p>
                  </button>
                );
              })}
            </div>
          )}
          {!!samples.length && <Samples list={samples} openDemo={openDemo} />}
          {!visible.length &&
            !samples.length &&
            db &&
            catalog.isSuccess &&
            (!all || search.trim()) && (
              <div className="empty">
                <p>No encontramos negocios con estos filtros.</p>
                {city && (
                  <button
                    onClick={() => {
                      locate("");
                      localStorage.municipio = "";
                    }}
                  >
                    Buscar en todo el país
                  </button>
                )}
                <button onClick={() => selectSector("all")}>
                  Ver categorías
                </button>
              </div>
            )}
          {!barber && !fav && !search.trim() && !type && (
            <Browse
              active={current ? [current] : active}
              query=""
              select={selectSector}
            />
          )}
          {all &&
            !search.trim() &&
            !visible.length &&
            !samples.length &&
            db &&
            catalog.isSuccess && (
              <p>
                Aún no hay negocios publicados {city ? "en " + city : ""}.{" "}
                {city && (
                  <button
                    onClick={() => {
                      locate("");
                      localStorage.municipio = "";
                    }}
                  >
                    Ver todo el país
                  </button>
                )}
              </p>
            )}
          <aside className="row">
            <h3>¿Tienes un negocio?</h3>
            <button onClick={() => navigate(3)}>Registrar mi negocio</button>
          </aside>
        </section>
      ) : tab === 0 && shop ? (
        <section className="shop" key={shop.id}>
          <StoreBanner
            name={shop.name}
            cover={photo(shop.specialty, shop.world)}
            back={() => navigate(0)}
          >
            <p>
              {shop.specialty} · {shop.city}
            </p>
          </StoreBanner>
          <input
            type="search"
            placeholder="Buscar en este comercio"
            aria-label="Buscar en este comercio"
            value={inside}
            onChange={(e) => searchShop(e.target.value)}
          />
          {inside && !shopItems.length && <p>Sin resultados.</p>}
          <p>{shop.description}</p>
          {uid ? (
            <Request shop={shop.id} />
          ) : (
            <button onClick={() => navigate(4)}>
              Entrar para solicitar cotización
            </button>
          )}
          <div className="tiles">
            {shopItems
              .filter((i) => !i.minutes)
              .map((i) => (
                <article key={i.id}>
                  <h3>{i.name}</h3>
                  <p>
                    {currency(i.price)} · {i.stock} disponibles
                  </p>
                  {i.stock > 0 && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => submit(i.id)}
                    >
                      Pedir una unidad · Pago en local
                    </button>
                  )}
                </article>
              ))}
          </div>
          <p>
            {shop.address}, {shop.city} ·{" "}
            <a href={"tel:" + shop.phone}>{shop.phone}</a> · En espera{" "}
            <b>{queue.data ?? "…"}</b>
          </p>
          {uid && (
            <button
              onClick={() =>
                run(() =>
                  favorites.some((f) => f.shop === selected)
                    ? db!.from("favorites").delete().eq("shop", selected)
                    : db!.from("favorites").insert({ shop: selected }),
                )
              }
            >
              {favorites.some((f) => f.shop === selected)
                ? "Quitar de favoritas"
                : "Guardar en favoritas"}
            </button>
          )}
          <h2>Servicios</h2>
          <div className="tiles">
            {shopItems
              .filter((i) => i.minutes)
              .map((i) => (
                <article key={i.id}>
                  <h3>{i.name}</h3>
                  <p>
                    {currency(i.price)} · {i.minutes} min · Pago en local
                  </p>
                  <div className="row">
                    <button
                      className="primary"
                      onClick={() => {
                        pick(i.id);
                        slot("");
                      }}
                    >
                      Reservar
                    </button>
                    <button disabled={busy} onClick={() => submit(i.id)}>
                      Tomar turno
                    </button>
                  </div>
                </article>
              ))}
          </div>
          {item && (
            <aside>
              <h3>
                {item.name} · {currency(item.price)}
              </h3>
              <form
                className="stack"
                onSubmit={(e) => {
                  const { instructions } = fields(e);
                  submit(item.id, { worker, at_time: time, instructions });
                }}
              >
                <label>
                  Profesional
                  <select
                    value={worker}
                    required
                    onChange={(e) => {
                      assign(e.target.value);
                      slot("");
                    }}
                  >
                    <option value="">Selecciona un profesional</option>
                    {staff
                      .filter((w) => w.shop === selected)
                      .map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Fecha
                  <input
                    type="date"
                    min={today()}
                    required
                    value={day}
                    onChange={(e) => {
                      date(e.target.value);
                      slot("");
                    }}
                  />
                </label>
                <label>
                  Hora dominicana
                  <select
                    value={time}
                    required
                    onChange={(e) => slot(e.target.value)}
                  >
                    <option value="">
                      {slots.isError
                        ? "Error al consultar"
                        : slots.data?.length === 0
                          ? "Sin disponibilidad"
                          : "Elige un horario"}
                    </option>
                    {slots.data?.map((x) => (
                      <option key={x.slot} value={x.slot}>
                        {local(x.slot)}
                      </option>
                    ))}
                  </select>
                </label>
                <textarea
                  name="instructions"
                  placeholder="Instrucciones opcionales"
                  maxLength={400}
                />
                <button
                  className="primary"
                  disabled={busy || !slots.data?.some((x) => x.slot === time)}
                >
                  Confirmar · Pago en local
                </button>
              </form>
            </aside>
          )}
          <h2>Reseñas verificadas</h2>
          {reviews
            .filter((r) => r.shop === selected)
            .map((r) => (
              <article key={r.ticket}>
                {r.stars} ★ · {r.body}
              </article>
            ))}
        </section>
      ) : tab === 1 ? (
        <>
          <h2 id="results" key={world + type} className="storeTitle">
            Tienda
          </h2>
          <p>Recoge y paga en el negocio.</p>
          {!!samples.length && <Samples list={samples} openDemo={openDemo} />}
          {catalog.isSuccess && !products.length && !samples.length && (
            <p>No hay productos para esta selección.</p>
          )}
          <div className="tiles">
            {products.map((i) => (
              <article key={i.id}>
                <h3>{i.name}</h3>
                <p>
                  {shops.find((s) => s.id === i.shop)?.name} ·{" "}
                  {currency(i.price)} · {i.stock} disponibles
                </p>
                {i.stock > 0 && (
                  <form
                    onSubmit={(e) =>
                      submit(i.id, { units: Number(fields(e).units) })
                    }
                  >
                    <label>
                      Unidades
                      <input
                        name="units"
                        type="number"
                        defaultValue="1"
                        min="1"
                        max={Math.min(99, i.stock)}
                        required
                      />
                    </label>
                    <button className="primary" disabled={busy}>
                      Hacer pedido
                    </button>
                  </form>
                )}
              </article>
            ))}
          </div>
        </>
      ) : tab === 2 ? (
        <>
          <h2>Mi actividad</h2>
          <Quotes uid={uid} shops={shops} />
          {activity()}
        </>
      ) : (
        <>
          <h2>Mi negocio</h2>
          <Admin
            uid={uid}
            shops={shops}
            worlds={worlds.data || []}
            places={places.data || []}
          />
          <p>Tu identificador para unirte a un equipo · {uid}</p>
          {shops
            .filter(
              (s) =>
                s.owner_id === uid ||
                staff.some((w) => w.account === uid && w.shop === s.id),
            )
            .map((s) => (
              <section key={s.id}>
                <h2>{s.name}</h2>
                {s.owner_id === uid && (
                  <>
                    <p>
                      Valor de operaciones completadas ·{" "}
                      {currency(
                        tickets
                          .filter(
                            (t) => t.shop === s.id && t.status === "Completado",
                          )
                          .reduce((a, t) => a + Number(t.amount), 0),
                      )}
                    </p>
                    <div className="tiles">
                      <article>
                        <h3>Caja e inventario</h3>
                        <p>
                          Efectivo registrado ·{" "}
                          {ledger.data
                            ? currency(
                                ledger.data
                                  .filter((c) => c.shop === s.id)
                                  .reduce((a, c) => a + Number(c.amount), 0),
                              )
                            : "Sin datos"}
                        </p>
                        {items
                          .filter((i) => i.shop === s.id && !i.minutes)
                          .map((i) => (
                            <form
                              key={i.id}
                              onSubmit={(e) => {
                                const units = Number(fields(e).units);
                                void run(() =>
                                  db!.rpc("replenish", {
                                    product: i.id,
                                    units,
                                  }),
                                );
                              }}
                            >
                              <label>
                                {i.name} · {i.stock} disponibles
                                <input
                                  name="units"
                                  type="number"
                                  min="1"
                                  max="10000"
                                  required
                                  placeholder="Unidades nuevas"
                                />
                              </label>
                              <button disabled={busy}>Reponer</button>
                            </form>
                          ))}
                      </article>
                      <article>
                        <h3>Agregar profesional</h3>
                        <form
                          onSubmit={(e) => {
                            const f = fields(e);
                            void run(() =>
                              db!.from("staff").insert({ ...f, shop: s.id }),
                            );
                          }}
                        >
                          <input
                            name="name"
                            placeholder="Nombre público"
                            required
                          />
                          <label>
                            ID de cuenta
                            <input name="account" required defaultValue={uid} />
                          </label>
                          <button>Agregar al equipo</button>
                        </form>
                      </article>
                      <article>
                        <h3>Publicar en catálogo</h3>
                        <form
                          onSubmit={(e) => {
                            const f = fields(e);
                            void run(() =>
                              db!.from("items").insert({ ...f, shop: s.id }),
                            );
                          }}
                        >
                          <input required name="name" placeholder="Nombre" />
                          <label>
                            Precio RD$
                            <input
                              type="number"
                              min=".01"
                              step=".01"
                              name="price"
                              required
                            />
                          </label>
                          <label>
                            Minutos (0 para producto)
                            <input
                              type="number"
                              min="0"
                              max="480"
                              defaultValue="30"
                              name="minutes"
                              required
                            />
                          </label>
                          <label>
                            Inventario inicial
                            <input
                              type="number"
                              min="0"
                              name="stock"
                              defaultValue="0"
                              required
                            />
                          </label>
                          <button>Publicar</button>
                        </form>
                      </article>
                    </div>
                  </>
                )}
                {staff
                  .filter(
                    (w) =>
                      w.shop === s.id &&
                      (w.account === uid || s.owner_id === uid),
                  )
                  .map((w) => (
                    <aside key={w.id}>
                      <h3>Horario de {w.name}</h3>
                      <form
                        onSubmit={(e) => {
                          const f = fields(e);
                          const mins = (v: string) =>
                            Number(v.slice(0, 2)) * 60 + Number(v.slice(3));
                          void run(() =>
                            db!
                              .from("staff")
                              .update({
                                opens: mins(f.opens),
                                closes: mins(f.closes),
                                days: f.days.split(",").map(Number),
                              })
                              .eq("id", w.id),
                          );
                        }}
                      >
                        {(["opens", "closes"] as const).map((k) => (
                          <label key={k}>
                            {k === "opens" ? "Entrada" : "Salida"}
                            <input
                              type="time"
                              name={k}
                              required
                              defaultValue={new Date(w[k] * 60000)
                                .toISOString()
                                .slice(11, 16)}
                            />
                          </label>
                        ))}
                        <label>
                          Días (0 domingo a 6 sábado)
                          <input
                            name="days"
                            pattern="[0-6](,[0-6])*"
                            defaultValue={w.days.join(",")}
                            required
                          />
                        </label>
                        <button>Actualizar horario</button>
                      </form>
                    </aside>
                  ))}
                {s.owner_id === uid && (
                  <Quotes uid={uid} shops={shops} shop={s.id} />
                )}
                {activity(s.id)}
              </section>
            ))}
          <aside>
            <h3>Registrar negocio</h3>
            <form
              onSubmit={(e) => {
                const f = fields(e);
                if (f.world === "barber") f.world = "beauty";
                void run(() => db!.from("shops").insert(f));
              }}
            >
              <label>
                Sector
                <select
                  name="world"
                  value={newWorld}
                  required
                  onChange={(e) => setNew(e.target.value)}
                >
                  {active.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Especialidad
                <select key={newWorld} name="specialty" required>
                  {active
                    .find((w) => w.code === newWorld)
                    ?.types.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                </select>
              </label>
              <label>
                Municipio
                <select name="city" required>
                  {cities.map((c) => (
                    <option key={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>
              <textarea
                name="description"
                maxLength={600}
                placeholder="Describe lo que ofreces"
              />
              {["Nombre", "Dirección", "Teléfono"].map((label, j) => (
                <input
                  key={label}
                  name={["name", "address", "phone"][j]}
                  placeholder={label}
                  required
                />
              ))}
              <button className="primary" disabled={busy}>
                Registrar
              </button>
            </form>
          </aside>
        </>
      )}
    </main>
  );
}
