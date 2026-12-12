import { useRef, useState, type ReactNode } from "react";
import {
  MapPin,
  ChevronDown,
  LocateFixed,
  ArrowLeft,
  UserRound,
  Store,
  ClipboardList,
  CalendarDays,
  ShoppingBag,
  Check,
} from "lucide-react";
import { normalize } from "./Browse";
import type { Place } from "./Local";

// Approximate town centers. Geolocation suggests a municipality only, never a delivery address.
const centers: Record<string, [number, number]> = {
  Bayaguana: [18.756, -69.636],
  "Monte Plata": [18.807, -69.784],
  "Santo Domingo Este": [18.486, -69.858],
  "Santo Domingo de Guzmán": [18.47, -69.93],
};
export function LocationPicker({
  city,
  cities,
  choose,
}: {
  city: string;
  cities: Place[];
  choose: (value: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, search] = useState(""),
    [note, setNote] = useState("");
  const options = Array.from(
    new Set([city, ...cities.map((c) => c.name)].filter(Boolean)),
  );
  function select(name: string) {
    choose(name);
    localStorage.municipio = name;
    dialog.current?.close();
  }
  function suggest() {
    if (!navigator.geolocation) {
      setNote("Selecciona tu municipio manualmente.");
      return;
    }
    setNote("Buscando el municipio más cercano…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const distances = options
          .filter((n) => centers[n])
          .map((n) => ({
            n,
            km:
              111 *
              Math.hypot(
                coords.latitude - centers[n][0],
                (coords.longitude - centers[n][1]) * 0.95,
              ),
          }))
          .sort((a, b) => a.km - b.km);
        const nearest = distances[0];
        if (nearest && nearest.km < 25) {
          search(nearest.n);
          setNote("Confirma el municipio sugerido o busca otro.");
        } else
          setNote(
            "No hay un municipio cercano disponible. Elige uno de la lista.",
          );
      },
      () => setNote("No pudimos obtener tu ubicación. Elige un municipio."),
      { timeout: 8000 },
    );
  }
  return (
    <>
      <button
        className="place"
        aria-label={"Municipio actual: " + (city || "Todo el país")}
        onClick={() => {
          search("");
          setNote("");
          dialog.current?.showModal();
        }}
      >
        <MapPin size={21} />
        <span>
          Explorar en<b>{city || "Todo el país"}</b>
        </span>
        <ChevronDown size={16} />
      </button>
      <dialog className="location" ref={dialog} aria-label="Elige tu municipio">
        <button
          aria-label="Cerrar ubicación"
          onClick={() => dialog.current?.close()}
        >
          <ArrowLeft />
        </button>
        <h2>¿Dónde quieres buscar?</h2>
        <input
          type="search"
          aria-label="Buscar municipio o provincia"
          placeholder="Municipio o provincia"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            setNote("");
          }}
        />
        <button onClick={suggest}>
          <LocateFixed size={19} />
          Mi ubicación actual
        </button>
        {note && <p role="status">{note}</p>}
        {options
          .filter((n) =>
            normalize(
              n + " " + (cities.find((c) => c.name === n)?.province || ""),
            ).includes(normalize(query)),
          )
          .map((n) => (
            <button key={n} onClick={() => select(n)}>
              <MapPin size={17} />
              {n}
              {city === n && <Check size={16} />}
            </button>
          ))}
        <button onClick={() => select("")}>Todos los municipios</button>
      </dialog>
    </>
  );
}
const steps = [
  [UserRound, "Crea tu cuenta"],
  [Store, "Registra el negocio"],
  [ClipboardList, "Añade tu catálogo"],
  [CalendarDays, "Configura horarios si das citas"],
  [Check, "Verifica la ficha pública"],
  [ShoppingBag, "Gestiona pedidos y turnos"],
] as const;
export function Partners({ children }: { children: ReactNode }) {
  return (
    <section className="partners">
      <div className="partner-banner">
        <div>
          <h1>Tu negocio en CercaGo</h1>
          <p>
            Deja que tus vecinos encuentren tu local, consulten tus precios y
            reserven contigo.
          </p>
        </div>
        {children}
      </div>
      <h2>Cómo empezar a vender</h2>
      <ol>
        {steps.map(([Icon, text], i) => (
          <li key={text}>
            <small>Paso {i + 1}</small>
            <Icon size={42} />
            {text}
          </li>
        ))}
      </ol>
      <details>
        <summary>¿Qué necesito para registrar mi negocio?</summary>
        <p>
          Una cuenta, nombre comercial, dirección, teléfono, municipio, sector y
          especialidad. Prepara también los precios de tus productos o la
          duración de tus servicios.
        </p>
      </details>
      <details>
        <summary>¿Cómo recibo los pedidos?</summary>
        <p>
          En Mi negocio puedes revisar los pedidos y turnos. El cliente paga en
          el establecimiento.
        </p>
      </details>
    </section>
  );
}
