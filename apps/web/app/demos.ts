// Temporary display fixtures. No database identifiers or payment integrations.
type Line = [
  category: string,
  name: string,
  detail: string,
  price: number,
  image: string,
];
export type Demo = {
  code: string;
  sector?: string;
  name: string;
  specialty: string;
  cover: string;
  lines: Line[];
  reservation?: boolean;
};
export const demos: Demo[] =
  process.env.NEXT_PUBLIC_HIDE_DEMOS === "true"
    ? []
    : [
        {
          code: "food",
          name: "La Casa del suager",
          specialty: "Restaurante",
          cover: "food",
          lines: [
            [
              "Platos de la casa",
              "La Suager doble",
              "Doble carne, queso cheddar, cebolla y salsa de la casa.",
              425,
              "food",
            ],
            [
              "Platos de la casa",
              "Pizza margarita",
              "Tomate, mozzarella y albahaca fresca. Ocho porciones.",
              590,
              "pizza",
            ],
            [
              "Platos de la casa",
              "Ensalada tropical",
              "Vegetales frescos, aguacate y aderezo de limón.",
              295,
              "restaurant",
            ],
            [
              "Platos de la casa",
              "Hamburguesa clásica",
              "Carne a la plancha con queso, lechuga y tomate.",
              325,
              "food",
            ],
            [
              "Postres",
              "Bizcocho de chocolate",
              "Una porción con crema de cacao.",
              175,
              "cake",
            ],
            [
              "Bebidas",
              "Café de la casa",
              "Café dominicano recién colado.",
              75,
              "coffee",
            ],
            [
              "Bebidas",
              "Ponche de frutas",
              "Frutas de temporada, hielo y hierbabuena.",
              125,
              "drinks",
            ],
          ],
        },
        {
          code: "market",
          name: "Colmado del suager",
          specialty: "Colmado",
          cover: "market",
          lines: [
            [
              "Frescos",
              "Canasta del día",
              "Vegetales para cuatro personas.",
              320,
              "market",
            ],
            [
              "Frescos",
              "Ensalada lista",
              "Mezcla de hojas y tomate.",
              150,
              "produce",
            ],
            [
              "Despensa",
              "Café tostado",
              "Paquete de media libra.",
              230,
              "coffee",
            ],
            [
              "Panadería",
              "Bizcocho familiar",
              "Seis porciones de chocolate.",
              650,
              "cake",
            ],
          ],
        },
        {
          code: "salon",
          sector: "beauty",
          name: "Salón del suager",
          specialty: "Salón",
          cover: "beauty",
          reservation: true,
          lines: [
            [
              "Cabello",
              "Lavado y secado",
              "Lavado, acondicionador y secado a blower · 50 min.",
              550,
              "beauty",
            ],
            [
              "Cabello",
              "Tratamiento hidratante",
              "Mascarilla y masaje capilar · 35 min.",
              650,
              "beauty",
            ],
            [
              "Uñas",
              "Manicura en gel",
              "Preparación de uñas y esmaltado en gel · 45 min.",
              700,
              "nails",
            ],
            [
              "Spa",
              "Masaje relajante",
              "Masaje de cuello y espalda · 30 min.",
              850,
              "spa",
            ],
          ],
        },
        {
          code: "barber",
          name: "Barbería del suager",
          specialty: "Barbería",
          cover: "barber",
          reservation: true,
          lines: [
            [
              "Cortes",
              "Degradado clásico",
              "Corte a máquina y terminación a tijera · 35 min.",
              350,
              "barber",
            ],
            [
              "Cortes",
              "Corte y lavado",
              "Lavado, corte y peinado · 45 min.",
              450,
              "beauty",
            ],
            [
              "Barba",
              "Perfilado de barba",
              "Toalla caliente y acabado · 20 min.",
              225,
              "barber",
            ],
            [
              "Cuidado",
              "Limpieza facial",
              "Exfoliación e hidratación · 30 min.",
              500,
              "spa",
            ],
          ],
        },
        {
          code: "motor",
          name: "Auto Centro del suager",
          specialty: "Taller",
          cover: "motor",
          reservation: true,
          lines: [
            [
              "Mantenimiento",
              "Revisión general",
              "Chequeo de niveles y diagnóstico básico · 45 min.",
              750,
              "motor",
            ],
            [
              "Mantenimiento",
              "Cambio de aceite",
              "Mano de obra, sin materiales · 30 min.",
              450,
              "tools",
            ],
            [
              "Lavado",
              "Lavado exterior",
              "Carrocería y aros · 25 min.",
              350,
              "wash",
            ],
            [
              "Lavado",
              "Lavado completo",
              "Exterior y aspirado interior · 50 min.",
              600,
              "wash",
            ],
          ],
        },
        {
          code: "home",
          name: "Ferretería del suager",
          specialty: "Ferretería",
          cover: "tools",
          lines: [
            [
              "Herramientas",
              "Juego de llaves",
              "Estuche con seis medidas.",
              890,
              "tools",
            ],
            [
              "Herramientas",
              "Alicate universal",
              "Mango antideslizante de ocho pulgadas.",
              325,
              "tools",
            ],
            [
              "Limpieza",
              "Kit para ventanas",
              "Limpiador, paño y escobilla.",
              280,
              "home",
            ],
            [
              "Limpieza",
              "Paños de microfibra",
              "Paquete de cuatro unidades.",
              190,
              "home",
            ],
          ],
        },
        {
          code: "shopping",
          name: "Suager Store",
          specialty: "Ropa",
          cover: "shopping",
          lines: [
            ["Ropa", "Camiseta básica", "Algodón, talla M.", 550, "clothes"],
            [
              "Ropa",
              "Camisa casual",
              "Corte regular, talla L.",
              1100,
              "shopping",
            ],
            [
              "Calzado",
              "Tenis rojos",
              "Modelo deportivo, talla 41.",
              2250,
              "shoes",
            ],
            [
              "Accesorios",
              "Audífonos",
              "Diadema ajustable y estuche.",
              1450,
              "tech",
            ],
          ],
        },
        {
          code: "fun",
          name: "Suager Eventos",
          specialty: "Eventos",
          cover: "fun",
          reservation: true,
          lines: [
            [
              "Eventos",
              "Noche acústica",
              "Entrada individual al concierto.",
              550,
              "fun",
            ],
            [
              "Eventos",
              "Tarde de amigos",
              "Mesa para cuatro personas.",
              1800,
              "community",
            ],
            ["Extras", "Bebida tropical", "Vaso de 16 onzas.", 180, "drinks"],
            ["Extras", "Pizza para compartir", "Ocho porciones.", 590, "pizza"],
          ],
        },
        {
          code: "community",
          name: "Club del suager",
          specialty: "Actividades",
          cover: "community",
          reservation: true,
          lines: [
            [
              "Talleres",
              "Café dominicano",
              "Aprende a preparar café filtrado · 60 min.",
              350,
              "coffee",
            ],
            [
              "Talleres",
              "Huerto en casa",
              "Materiales y semillas incluidos · 90 min.",
              450,
              "market",
            ],
            [
              "Encuentros",
              "Club de lectura",
              "Registro individual · 60 min.",
              0,
              "community",
            ],
            [
              "Encuentros",
              "Música local",
              "Encuentro de artistas · 90 min.",
              150,
              "fun",
            ],
          ],
        },
      ];
