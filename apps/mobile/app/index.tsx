declare const process: { env: Record<string, string | undefined> };
import "react-native-url-polyfill/auto";
import { useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  Pressable,
  Alert,
  View,
  StyleSheet,
} from "react-native";
import { createClient } from "@supabase/supabase-js";
import * as secure from "expo-secure-store";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL,
  key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const db =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: {
            getItem: secure.getItemAsync,
            setItem: secure.setItemAsync,
            removeItem: secure.deleteItemAsync,
          },
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;
const style = StyleSheet.create({
  card: {
    padding: 16,
    marginVertical: 8,
    borderRadius: 16,
    backgroundColor: "#222422",
    color: "white",
  },
  button: {
    padding: 14,
    backgroundColor: "#b8f64a",
    borderRadius: 14,
    marginVertical: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    marginVertical: 20,
  },
});
function Action({ label, run }: { label: string; run: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={style.button} onPress={run}>
      <Text style={{ fontWeight: "bold" }}>{label}</Text>
    </Pressable>
  );
}
export default function Index() {
  const [categories, setCategories] = useState<
      { code: string; name: string }[]
    >([]),
    [sector, setSector] = useState(""),
    [city, setCity] = useState("Bayaguana");
  const [email, E] = useState(""),
    [password, P] = useState(""),
    [uid, U] = useState(""),
    [day, D] = useState(
      new Date(Date.now() - 14400000).toISOString().slice(0, 10),
    ),
    [slots, S] = useState<string[]>([]),
    [choice, C] = useState({ service: "", worker: "" }),
    [shops, H] = useState<
      {
        id: string;
        name: string;
        address: string;
        world: string;
        specialty: string;
        city: string;
        items: { id: string; name: string; minutes: number; price: number }[];
        staff: { id: string; name: string }[];
      }[]
    >([]),
    [orders, O] = useState<
      {
        id: string;
        kind: string;
        status: string;
        number: number;
        starts: string;
      }[]
    >([]);
  async function load() {
    if (!db) return;
    const categories = await db
      .from("worlds")
      .select("code,name")
      .eq("enabled", true)
      .order("rank");
    if (categories.data) setCategories(categories.data);
    const r = await db
      .from("shops")
      .select(
        "id,name,address,city,world,specialty,items(id,name,minutes,price),staff(id,name)",
      );
    if (r.error) Alert.alert(r.error.message);
    else H(r.data);
    if (uid) {
      const t = await db
        .from("tickets")
        .select("id,kind,status,number,starts")
        .eq("customer", uid)
        .order("created", { ascending: false });
      if (t.error) Alert.alert(t.error.message);
      else O(t.data);
    }
  }
  useEffect(() => {
    const auth = db?.auth.onAuthStateChange((_, s) => {
      U(s?.user.id || "");
      O([]);
      P("");
    });
    return () => auth?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    void load();
  }, [uid]);
  async function book(service: string, worker?: string, at_time?: string) {
    if (!uid) return Alert.alert("Inicia sesión para continuar");
    const r = await db!.rpc("submit", { service, worker, at_time });
    if (r.error) return Alert.alert(r.error.message);
    S([]);
    Alert.alert("Confirmado", "Pago en el local");
    await load();
  }
  return (
    <ScrollView
      style={{ backgroundColor: "#101110" }}
      contentContainerStyle={{ padding: 20, paddingBottom: 70 }}
    >
      <Text style={style.title}>Tu ciudad. Tu mundo. Una sola aplicación.</Text>
      {!db ? (
        <Text style={style.card}>Falta conectar Supabase.</Text>
      ) : (
        <>
          {uid ? (
            <Action label="Salir" run={() => db.auth.signOut()} />
          ) : (
            <>
              <TextInput
                style={style.card}
                placeholderTextColor="#aaa"
                placeholder="Correo"
                autoCapitalize="none"
                value={email}
                onChangeText={E}
              />
              <TextInput
                style={style.card}
                secureTextEntry
                placeholderTextColor="#aaa"
                placeholder="Contraseña"
                value={password}
                onChangeText={P}
              />
              <Action
                label="Entrar"
                run={async () => {
                  const r = await db.auth.signInWithPassword({
                    email,
                    password,
                  });
                  if (r.error) Alert.alert(r.error.message);
                }}
              />
              <Action
                label="Crear cuenta"
                run={async () => {
                  const r = await db.auth.signUp({ email, password });
                  Alert.alert(r.error?.message || "Revisa tu correo");
                }}
              />
            </>
          )}
          <Action label="Actualizar" run={load} />
          {orders.map((t) => (
            <Text style={style.card} key={t.id}>
              {t.kind} #{t.number} · {t.status}{" "}
              {t.starts && new Date(t.starts).toLocaleString()}
            </Text>
          ))}
          <Text style={style.title}>Fecha de la cita</Text>
          <TextInput
            style={style.card}
            value={day}
            onChangeText={(v) => {
              D(v);
              S([]);
            }}
          />
          <TextInput
            placeholder="Municipio"
            placeholderTextColor="#aaa"
            style={style.card}
            value={city}
            onChangeText={setCity}
          />
          <ScrollView horizontal>
            {[{ name: "Todo", code: "" }, ...categories].map((x) => (
              <Pressable
                key={x.code}
                style={sector === x.code ? style.button : style.card}
                onPress={() => setSector(x.code)}
              >
                <Text style={{ color: sector === x.code ? "black" : "white" }}>
                  {x.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {shops
            .filter(
              (s) =>
                (!sector || s.world === sector) &&
                s.city.toLowerCase().includes(city.toLowerCase()),
            )
            .map((s) => (
              <View key={s.id} style={style.card}>
                <Text style={style.title}>{s.name}</Text>
                <Text style={{ color: "white" }}>
                  {s.specialty} · {s.city} · {s.address}
                </Text>
                {s.items.map((i) => (
                  <View key={i.id}>
                    <Text style={style.card}>
                      {i.name} · RD$ {i.price}
                    </Text>
                    <Action
                      label={i.minutes ? "Tomar turno" : "Pedir una unidad"}
                      run={() => book(i.id)}
                    />
                    {i.minutes > 0 &&
                      s.staff.map((w) => (
                        <View key={w.id}>
                          <Action
                            label={"Consultar horas con " + w.name}
                            run={async () => {
                              const c = { service: i.id, worker: w.id };
                              const r = await db.rpc("slots", { ...c, day });
                              C(c);
                              S(
                                r.data?.map((x: { slot: string }) => x.slot) ||
                                  [],
                              );
                              if (!r.data?.length)
                                Alert.alert(
                                  r.error?.message || "Sin disponibilidad",
                                );
                            }}
                          />
                          {choice.service === i.id &&
                            choice.worker === w.id &&
                            slots.map((t) => (
                              <Action
                                key={t}
                                label={
                                  "Reservar · " +
                                  new Date(t).toLocaleString("es-DO", {
                                    timeZone: "America/Santo_Domingo",
                                  })
                                }
                                run={() => book(i.id, w.id, t)}
                              />
                            ))}
                        </View>
                      ))}
                  </View>
                ))}
              </View>
            ))}
        </>
      )}
    </ScrollView>
  );
}
