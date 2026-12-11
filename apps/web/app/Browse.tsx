import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { useRef } from "react";
import type { World } from "./Local";

const groups: [string, string[]][] = [
  [
    "¿Qué se te antoja?",
    [
      "Comida rápida",
      "Pizzería",
      "Restaurante",
      "Repostería",
      "Cafetería",
      "Drinks",
    ],
  ],
  ["Tiempo para ti", ["Barbería", "Salón", "Uñas", "Spa", "Eventos"]],
  ["De compras", ["Supermercado", "Zapatos", "Tecnología", "Ropa", "Colmado"]],
  [
    "Para tu casa y tu vehículo",
    ["Car wash", "Ferretería", "Limpieza", "Taller"],
  ],
];
const photos: Record<string, string> = {
  "Comida rápida": "food",
  Pizzería: "pizza",
  Restaurante: "restaurant",
  Repostería: "cake",
  Cafetería: "coffee",
  Drinks: "drinks",
  Barbería: "barber",
  Salón: "beauty",
  Uñas: "nails",
  Spa: "spa",
  Eventos: "fun",
  Supermercado: "produce",
  Zapatos: "shoes",
  Tecnología: "tech",
  Ropa: "clothes",
  Colmado: "market",
  "Car wash": "wash",
  Ferretería: "tools",
  Limpieza: "home",
  Taller: "motor",
};
const names: Record<string, string> = {
  Pizzería: "Pizzerías",
  Restaurante: "Restaurantes",
  Cafetería: "Cafeterías",
  Repostería: "Reposterías",
  Barbería: "Barberías",
  Salón: "Salones de belleza",
  Supermercado: "Supermercados",
  Colmado: "Colmados",
  Taller: "Talleres",
  Ferretería: "Ferreterías",
};
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function photo(name: string, world: string) {
  const code = photos[name] || world;
  return (
    "/catalog/" +
    ([
      "food",
      "beauty",
      "fun",
      "market",
      "home",
      "motor",
      "community",
      "shopping",
      ...Object.values(photos),
    ].includes(code)
      ? code
      : "community") +
    ".webp"
  );
}
function Lane({
  title,
  entries,
  select,
}: {
  title: string;
  entries: { name: string; world: World }[];
  select: (code: string, name: string) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  function shift(dir: number) {
    const el = rail.current;
    if (!el) return;
    const end = el.scrollWidth - el.clientWidth;
    const left =
      dir === 1 && el.scrollLeft >= end - 2
        ? 0
        : dir === -1 && el.scrollLeft < 2
          ? end
          : el.scrollLeft + dir * el.clientWidth * 0.85;
    el.scrollTo({
      left,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  return (
    <section className="lane">
      <div className="row">
        <h2>{title}</h2>
        {entries.length > 4 && (
          <div className="arrows">
            <button
              aria-label={"Anterior · " + title}
              onClick={() => shift(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              aria-label={"Siguiente · " + title}
              onClick={() => shift(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
      <div ref={rail} className="rail">
        {entries.map(({ name, world }) => (
          <button key={name} onClick={() => select(world.code, name)}>
            <div className="cover">
              <img
                src={photo(name, world.code)}
                alt=""
                loading="lazy"
                width={520}
                height={329}
              />
            </div>
            <span>
              {names[name] || name}
              <ArrowRight size={18} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Browse({
  active,
  query,
  select,
}: {
  active: World[];
  query: string;
  select: (code: string, name: string) => void;
}) {
  const matches = active.flatMap((world) =>
    world.types.map((name) => ({ world, name })),
  );
  if (query.trim()) {
    const entries = matches.filter(({ name, world }) =>
      normalize([name, names[name], world.name].join(" ")).includes(
        normalize(query),
      ),
    );
    return entries.length ? (
      <div className="kinds">
        {entries.map(({ name, world }) => (
          <button
            key={world.code + name}
            onClick={() => select(world.code, name)}
          >
            {name}
          </button>
        ))}
      </div>
    ) : null;
  }
  return groups.map(([title, types]) => {
    const entries = types.flatMap((name) =>
      matches.filter((entry) => entry.name === name).slice(0, 1),
    );
    return entries.length ? (
      <Lane key={title} title={title} entries={entries} select={select} />
    ) : null;
  });
}
