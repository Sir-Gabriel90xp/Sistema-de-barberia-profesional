import pg from "pg";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const url = process.env.TEST_DATABASE_URL;
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw Error("Usa una base local vacía");
const pool = new pg.Pool({ connectionString: url });
const root = await pool.connect();
await root.query(
  `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key default gen_random_uuid());create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid',true)::uuid $$;grant usage on schema auth to authenticated,anon;`,
);
await root.query(
  readFileSync("supabase/migrations/202612110001_core.sql", "utf8"),
);
await root.query(
  readFileSync("supabase/migrations/202612110002_operations.sql", "utf8"),
);
await root.query(
  readFileSync("supabase/migrations/202612110003_city.sql", "utf8"),
);
await root.query(
  "alter table auth.users add column email text, add column email_confirmed_at timestamptz",
);
await root.query(
  readFileSync("supabase/migrations/202612110004_invitation.sql", "utf8"),
);
await root.query(
  readFileSync("supabase/migrations/202612110005_checkout.sql", "utf8"),
);
async function actor() {
  const c = await pool.connect();
  const id = (
    await root.query("insert into auth.users default values returning id")
  ).rows[0].id;
  await c.query("set role authenticated;set app.uid='" + id + "'");
  return async (sql, ...args) => (await c.query(sql, args)).rows;
}
const owner = await actor(),
  a = await actor(),
  b = await actor();
const [{ id: s }] = await owner(
  "insert into shops(name,address,phone) values('Prueba','Calle 1','8090000000') returning id",
);
await assert.rejects(
  a("insert into items(shop,name,price,minutes) values($1,'Ataque',10,15)", s),
);
const [{ id: w }] = await owner(
  "insert into staff(shop,name,days) values($1,'Test','{0,1,2,3,4,5,6}') returning id",
  s,
);
const [{ id: i }, { id: p }] = await owner(
  "insert into items(shop,name,price,minutes,stock) values($1,'Corte',500,30,0),($1,'Gel',250,0,1) returning id",
  s,
);
const [x, y, z] = await a("select * from slots($1,$2,current_date+2)", w, i);
async function race(run) {
  const results = await Promise.allSettled([run(a), run(b)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  return results.find((r) => r.status === "fulfilled").value[0];
}
const t = await race((q) => q("select * from submit($1,$2,$3)", i, w, x.slot));
await assert.rejects(a("select * from submit($1,$2,$3)", i, w, y.slot));
await a("select * from submit($1,$2,$3)", i, w, z.slot);
assert.equal((await owner("select * from tickets")).length, 2);
assert.equal(
  (await a("select * from tickets")).length +
    (await b("select * from tickets")).length,
  2,
);
await assert.rejects(b("select transition($1,'En curso')", t.id));
const order = await race((q) => q("select * from submit($1)", p));
assert.equal((await a("select stock from items where id=$1", p))[0].stock, 0);
await owner("select transition($1,'Cancelado')", order.id);
await assert.rejects(owner("select transition($1,'Cancelado')", order.id));
assert.equal((await a("select stock from items where id=$1", p))[0].stock, 1);
await a("select * from submit($1)", i);
await assert.rejects(a("select * from submit($1)", i));
assert.equal((await a("select queue_size($1) n", s))[0].n, "1");
await assert.rejects(a("select owner_id from shops"));
assert.equal((await a("select owner_id from directory"))[0].owner_id, null);
await owner("select transition($1,'En curso')", t.id);
await owner("select transition($1,'Completado')", t.id);
await assert.rejects(a("select collect($1)", t.id));
await owner("select collect($1)", t.id);
await assert.rejects(owner("select collect($1)", t.id));
assert.equal((await b("select * from cash_receipts")).length, 0);
await owner("select replenish($1,3)", p);
await assert.rejects(a("select replenish($1,1)", p));
assert.equal((await a("select stock from items where id=$1", p))[0].stock, 4);
console.log("OK: caja, directorio privado y reposición");
console.log(
  "OK: acceso, reservas simultáneas, solapamiento, límites, pedidos, reposición y cola",
);
assert.equal((await a("select * from directory"))[0].specialty, "Barbería");
await assert.rejects(a("select manage_shop($1,false,'Inicial')", s));
await a("update accounts set role='admin'");
assert.equal((await a("select is_admin() admin"))[0].admin, false);
const [{ id: q }] = await a(
  "insert into quotes(shop,details) values($1,'Servicio a domicilio') returning id",
  s,
);
assert.equal((await b("select * from quotes")).length, 0);
await assert.rejects(b("select answer_quote($1,'Cotizada',100)", q));
await owner("select answer_quote($1,'Cotizada',200)", q);
await a("select answer_quote($1,'Aceptada')", q);
await assert.rejects(a("select answer_quote($1,'Rechazada')", q));
const [{ id: food }] = await owner(
  "insert into shops(name,city,address,phone,world,specialty) values('Prueba','Bayaguana','Calle 1','8090000000','food','Cafetería') returning id",
);
await root.query(
  "update accounts set role='admin' where id=(select owner_id from shops limit 1)",
);
await owner("select manage_shop($1,false,'Inicial')", food);
assert.equal((await a("select * from directory where id=$1", food)).length, 0);
await root.query("set role anon");
assert.equal((await root.query("select * from directory")).rows.length, 1);
assert.equal(
  (await root.query("select * from professionals")).rows[0].account,
  null,
);
console.log(
  "OK: categorías, cotización, administración, suspensión y navegación anónima",
);
await root.query("reset role");
await root.query(
  "insert into private.admin_invitation(email) values ('local@example.test')",
);
const [{ id: pending }] = (
  await root.query(
    "insert into auth.users(email) values ('local@example.test') returning id",
  )
).rows;
const roleOf = async () =>
  (await root.query("select role from accounts where id=$1", [pending])).rows[0]
    .role;
assert.equal(await roleOf(), "member");
await root.query("update auth.users set email_confirmed_at=now() where id=$1", [
  pending,
]);
assert.equal(await roleOf(), "admin");
assert.equal(
  (await root.query("select * from private.admin_invitation")).rows.length,
  0,
);
console.log("OK: invitación de un solo uso después de confirmar correo");
const [{ id: other }] = await owner(
  "insert into items(shop,name,price,minutes,stock) values($1,'Champú',100,0,2) returning id",
  s,
);
await assert.rejects(
  a("insert into shipping(shop,zone) values($1,'Centro')", s),
);
await owner(
  "insert into shipping(shop,zone,fee,enabled) values($1,'Centro',75,true)",
  s,
);
const basket = JSON.stringify([
  { id: p, qty: 2 },
  { id: other, qty: 1 },
]);
const submit = (client, key, total = 675, cart = basket) =>
  client(
    "select checkout($1,$2,$3,$4,'Calle Ocho 1','8090000000') as id",
    s,
    cart,
    key,
    total,
  );
await assert.rejects(submit(a, crypto.randomUUID(), 1));
await assert.rejects(
  submit(
    a,
    crypto.randomUUID(),
    675,
    JSON.stringify([
      { id: p, qty: 1 },
      { id: p, qty: 1 },
    ]),
  ),
);
const key = crypto.randomUUID();
const a2 = await pool.connect();
const [{ uid }] = await a("select auth.uid() uid");
await a2.query("set role authenticated;set app.uid='" + uid + "'");
const [[first], [retry]] = await Promise.all([
  submit(a, key),
  submit(async (sql, ...args) => (await a2.query(sql, args)).rows, key),
]);
assert.equal(first.id, retry.id);
assert.equal((await a("select stock from items where id=$1", p))[0].stock, 2);
assert.equal(
  (await b("select destination from tickets where id=$1", first.id)).length,
  0,
);
await assert.rejects(b("select transition($1,'Cancelado')", first.id));
await a("select transition($1,'Cancelado')", first.id);
await assert.rejects(a("select transition($1,'Cancelado')", first.id));
assert.equal((await a("select stock from items where id=$1", p))[0].stock, 4);
assert.equal(
  (await a("select stock from items where id=$1", other))[0].stock,
  2,
);
const [{ id: delivery }] = await submit(a, crypto.randomUUID());
await assert.rejects(owner("select transition($1,'Completado')", delivery));
for (const state of ["En curso", "Listo", "En camino", "Completado"])
  await owner("select transition($1,$2)", delivery, state);
assert.equal(
  (await a("select timeline from tickets where id=$1", delivery))[0].timeline
    .length,
  5,
);
await owner("select collect($1)", delivery);
assert.equal(
  (await owner("select amount from cash_receipts where ticket=$1", delivery))[0]
    .amount,
  "675.00",
);
const pickup = await race((client) =>
  client("select checkout($1,$2,$3,600) id", s, basket, crypto.randomUUID()),
);
for (const state of ["En curso", "Listo", "Completado"])
  await owner("select transition($1,$2)", pickup.id, state);
console.log(
  "OK: carrito, doble envío concurrente, tarifa, privacidad, entrega, recogida y caja",
);
process.exit(0);
