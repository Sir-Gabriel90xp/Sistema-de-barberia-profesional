create table public.accounts(
 id uuid primary key references auth.users on delete cascade,
 role text not null default 'member' check(role in ('member','editor','admin')),
 enabled boolean not null default true);
create function private.new_member() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.accounts(id) values(new.id) on conflict do nothing; return new;end$$;
create trigger cercago_account after insert on auth.users for each row execute function private.new_member();
insert into public.accounts(id) select id from auth.users on conflict do nothing;
create function public.is_admin() returns boolean stable language sql security definer set search_path='' as $$select exists(select from public.accounts where id=auth.uid() and enabled and role='admin')$$;
create function public.is_active() returns boolean stable language sql security definer set search_path='' as $$select exists(select from public.accounts where id=auth.uid() and enabled)$$;
create table public.worlds(code text primary key check(code ~ '^[a-z][a-z0-9_]{1,29}$'),name text unique not null, color text not null check(color ~ '^#[0-9a-fA-F]{6}$'),rank int not null default 100,enabled boolean not null default true,types text[] not null default '{}');
insert into public.worlds(code,name,color,rank,types) values
('food','Comida','#FF9962',1,'{Restaurante,Cafetería,Pizzería,Repostería,Drinks,Bar,Comida rápida}'),
('market','Comercios','#54E4A4',2,'{Colmado,Supermercado,Bodega,Minimarket,Planta de agua,Distribuidor}'),
('beauty','Belleza','#F3A7EF',3,'{Barbería,Salón,Uñas,Maquillaje,Spa,Estética}'),
('motor','Motor','#78B8FF',4,'{Gomera,Repuestos,Taller,Car wash,Lubricantes,Baterías,Grúa}'),
('home','Hogar','#FFD358',5,'{Ferretería,Electricidad,Plomería,Limpieza,Construcción,Mantenimiento}'),
('shopping','Shopping','#BDA2FF',6,'{Ropa,Zapatos,Tecnología,Accesorios,Perfumes,Regalos}'),
('fun','Ocio','#FF89BE',7,'{Eventos,Entretenimiento,Locales,Excursiones,Actividades}'),
('community','Comunidad','#52E7DE',8,'{Noticias,Empleos,Clasificados,Inmuebles,Anuncios,Actividades}');
create table public.places(name text primary key,province text not null, enabled boolean not null default true);
insert into public.places values('Bayaguana','Monte Plata',true),('Monte Plata','Monte Plata',true),('Santo Domingo Este','Santo Domingo',true),('Santo Domingo de Guzmán','Distrito Nacional',true);
insert into public.places select distinct city,'Sin asignar',true from public.shops on conflict do nothing;
create table public.plans(name text primary key,monthly numeric(10,2) not null check(monthly>=0),commission numeric(5,2) not null check(commission between 0 and 100));
insert into public.plans values('Inicial',0,0);
alter table public.shops add column world text not null default 'beauty' references public.worlds,add column specialty text not null default 'Barbería',add column description text check(length(description)<=600),add column enabled boolean not null default true,add column plan text not null default 'Inicial' references public.plans;
revoke insert on public.shops from authenticated;
grant insert(name,city,address,phone,world,specialty,description) on public.shops to authenticated;
grant select(world,specialty,description,enabled) on public.shops to anon,authenticated;
create function private.validate_shop() returns trigger language plpgsql security definer set search_path='' as $$
begin
if not exists(select from public.worlds where code=new.world and enabled and new.specialty=any(types)) or not exists(select from public.places where name=new.city and enabled) then raise exception 'Categoría o municipio no disponible';end if;return new;
end$$;
create trigger valid_shop before insert or update of city,world,specialty on public.shops for each row execute function private.validate_shop();
create or replace view public.directory with(security_invoker=true) as select id,name,address,city,phone,case when public.owns(id) then auth.uid() end owner_id,world,specialty,description,enabled from public.shops;
create or replace view public.professionals with(security_invoker=true) as select id,name,shop,days,opens,closes,case when public.assigned(id) then auth.uid() end account from public.staff;
create function public.manage_shop(business uuid,availability boolean,tariff text) returns void language plpgsql security definer set search_path='' as $$
begin if not public.is_admin() then raise exception 'Acceso restringido';end if;
update public.shops set enabled=availability,plan=tariff where id=business;end$$;
create function public.shop_plan(business uuid) returns text language sql stable security definer set search_path='' as $$select plan from public.shops where id=business and (public.is_admin() or public.owns(id))$$;
create table public.bulletins(id uuid primary key default gen_random_uuid(), city text not null references public.places,kind text not null,title text not null check(length(title) between 3 and 140), body text not null check(length(body) between 3 and 3000), created timestamptz not null default now());
do $$declare rel text;begin
foreach rel in array array['accounts','worlds','places','plans','bulletins'] loop
execute format('alter table public.%I enable row level security',rel);
execute format('revoke all on public.%I from public,anon,authenticated',rel);
execute format('grant select,insert,update,delete on public.%I to authenticated',rel);
execute format('create policy administration on public.%I for all to authenticated using(public.is_admin()) with check(public.is_admin())',rel);
if rel not in ('accounts','plans') then
execute format('grant select on public.%I to anon',rel);
execute format('create policy catalog on public.%I for select using(%s)',rel,case when rel='bulletins' then 'true' else 'enabled' end);
end if;
end loop;
end$$;
revoke insert,delete on public.accounts from authenticated;
create policy self on public.accounts for select to authenticated using(id=auth.uid());
create policy editing on public.bulletins for insert to authenticated with check(exists(select from public.accounts where id=auth.uid() and enabled and role='editor'));
create function public.available(s uuid) returns boolean stable language sql security definer set search_path='' as $$
select exists(select from public.shops b join public.worlds w on w.code=b.world join public.places p on p.name=b.city join public.accounts a on a.id=b.owner_id where b.id=s and b.enabled and p.enabled and w.enabled and a.enabled)$$;
drop policy browse on public.shops;
create policy browse on public.shops for select using(public.available(id) or public.is_admin());
drop policy browse on public.items;
create policy browse on public.items for select using(public.available(shop));
drop policy browse on public.staff;
create policy browse on public.staff for select using(public.available(shop) or public.owns(shop));
create table public.quotes(id uuid primary key default gen_random_uuid(),shop uuid not null references public.shops, customer uuid not null default auth.uid() references auth.users, details text not null check(length(trim(details)) between 5 and 800), amount numeric(12,2) check(amount>0),response text check(length(response)<=600),status text default 'Solicitada' not null,created timestamptz default now() not null);
alter table public.quotes enable row level security;
revoke all on public.quotes from public,anon,authenticated;
grant select,insert(shop,details) on public.quotes to authenticated;
create policy participants on public.quotes for select to authenticated using(customer=auth.uid() or public.owns(shop));
create policy request on public.quotes for insert to authenticated with check(customer=auth.uid() and public.available(shop) and public.is_active());
create function public.answer_quote(q uuid,decision text,price numeric default null,reply text default '') returns void language plpgsql security definer set search_path='' as $$
declare r public.quotes;
begin
select * into strict r from public.quotes where id=q for update;
if not public.is_active() or not public.available(r.shop) then raise exception 'Operación suspendida';end if;
if public.owns(r.shop) and decision='Cotizada' and r.status='Solicitada' and price>0 then
update public.quotes set amount=price,response=reply,status=decision where id=q;
elsif r.customer=auth.uid() and r.status='Cotizada' and decision in ('Aceptada','Rechazada') then
update public.quotes set status=decision where id=q;
else raise exception 'Operación no permitida';end if;
end$$;
create function private.check_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
if not public.is_active() then raise exception 'Cuenta suspendida';end if;
if tg_table_name='tickets' and tg_op='INSERT' then if not public.available(new.shop) then raise exception 'Negocio no disponible';end if;end if;
return new;
end$$;
do $$declare rel text;begin
foreach rel in array array['shops','staff','items','tickets','favorites','reviews','cash_receipts'] loop
execute format('create trigger check_access before insert or update on public.%I for each row execute function private.check_access()',rel);
end loop;
end$$;
revoke execute on function public.manage_shop(uuid,boolean,text),public.shop_plan(uuid),public.answer_quote(uuid,text,numeric,text) from public,anon;
grant execute on function public.manage_shop(uuid,boolean,text),public.shop_plan(uuid),public.answer_quote(uuid,text,numeric,text) to authenticated;
grant execute on function public.available(uuid),public.is_active(),public.is_admin() to anon,authenticated;
create index quotes_shop on public.quotes(shop);
create index quotes_customer on public.quotes(customer);
create index catalog_city on public.shops(city,world);
