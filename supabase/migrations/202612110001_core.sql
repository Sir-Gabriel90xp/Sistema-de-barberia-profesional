create extension if not exists btree_gist;
create table shops(id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users, name text not null check(length(trim(name)) between 2 and 90), city text not null default 'Bayaguana', address text not null check(length(address) between 3 and 240), phone text not null check(phone ~ '^[+0-9 -]{7,20}$'));
create table staff(id uuid primary key default gen_random_uuid(), shop uuid not null references shops, account uuid not null default auth.uid() references auth.users, name text not null check(length(name) between 1 and 90), opens int default 540 not null, closes int default 1080 not null, days int[] not null default '{1,2,3,4,5,6}', unique(shop,account),check(opens>=0 and closes<=1440 and opens<closes));
create table items(id uuid primary key default gen_random_uuid(),shop uuid not null references shops,name text not null check(length(name) between 2 and 100), price numeric(12,2) not null check(price>0), minutes int not null check(minutes between 0 and 480),stock int not null default 0 check(stock>=0));
create table tickets(id uuid primary key default gen_random_uuid(),number bigint generated always as identity,customer uuid not null references auth.users, shop uuid not null references shops,person uuid references staff,item uuid references items,kind text not null check(kind in ('Cita','Turno','Pedido')),status text not null default 'Confirmado', starts timestamptz, ends timestamptz, amount numeric(14,2) not null, qty int not null, note text check(length(note)<=400),created timestamptz not null default now(),exclude using gist(person with =,tstzrange(starts,ends,'[)') with &&) where(kind='Cita' and status<>'Cancelado'));
create unique index waiting on tickets(customer,shop) where kind='Turno' and status in ('Confirmado','En curso');
create index by_shop on tickets(shop,created desc);
create index by_user on tickets(customer,created desc);
create table favorites(customer uuid default auth.uid() references auth.users,shop uuid references shops,primary key(customer,shop));
create table reviews(ticket uuid primary key references tickets,shop uuid not null references shops,stars int not null check(stars between 1 and 5),body text not null check(length(body) between 1 and 500));
create function owns(s uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$select exists(select from shops where id=s and owner_id=auth.uid())$$;
alter table shops enable row level security;
alter table staff enable row level security;
alter table items enable row level security;
alter table tickets enable row level security;
alter table favorites enable row level security;
alter table reviews enable row level security;
revoke all on shops,staff,items,tickets,favorites,reviews from public,anon,authenticated;
grant select on shops,staff,items,reviews to anon,authenticated;
grant select on tickets,favorites to authenticated;
grant insert on shops,staff,items,favorites,reviews to authenticated;
grant delete on favorites to authenticated;
grant update(opens,closes,days) on staff to authenticated;
grant update(name,address,phone,city) on shops to authenticated;
grant update(price,name) on items to authenticated;
create policy browse on shops for select using(true);
create policy browse on items for select using(true);
create policy browse on staff for select using(true);
create policy browse on reviews for select using(true);
create policy manage on shops for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy manage on items for all using(owns(shop)) with check(owns(shop));
create policy add on staff for insert with check(owns(shop));
create policy schedule on staff for update using(owns(shop) or account=auth.uid());
create policy personal on favorites for all using(customer=auth.uid());
create policy receipt on tickets for select using(customer=auth.uid() or owns(shop) or exists(select from staff where id=tickets.person and account=auth.uid()));
create policy verified on reviews for insert with check(exists(select from tickets t where t.id=reviews.ticket and t.shop=reviews.shop and t.customer=auth.uid() and t.status='Completado'));
create function slots(worker uuid, service uuid, day date) returns table(slot timestamptz) language sql stable security definer set search_path=public,pg_temp as $$
select v from staff w join items i on i.shop=w.shop cross join lateral generate_series((day::timestamp at time zone 'America/Santo_Domingo')+w.opens*interval '1 minute',(day::timestamp at time zone 'America/Santo_Domingo')+(w.closes-i.minutes)*interval '1 minute',interval '15 minutes') v
where w.id=worker and i.id=service and i.minutes>0 and extract(dow from day)::int=any(w.days) and v>now() and v<now()+interval '90 days' and not exists(select from tickets t where t.person=w.id and kind='Cita' and status<>'Cancelado' and tstzrange(t.starts,t.ends) && tstzrange(v,v+i.minutes*interval '1 minute')) order by v
$$;
create function submit(service uuid, worker uuid default null, at_time timestamptz default null, units int default 1, instructions text default '') returns tickets language plpgsql security definer set search_path=public,pg_temp as $$
declare i items; t tickets; k text;
begin
if auth.uid() is null or units is null or units not between 1 and 99 then raise exception 'Solicitud inválida'; end if;
select * into strict i from items where id=service;
if i.minutes=0 then
k:='Pedido';
update items set stock=stock-units where id=service and stock>=units returning * into i;
if not found or worker is not null or at_time is not null then raise exception 'Inventario insuficiente o pedido inválido'; end if;
else
if units<>1 then raise exception 'Selecciona un servicio'; end if;
if at_time is null then
k:='Turno';
if worker is not null then raise exception 'Turno general';end if;
else
k:='Cita';
perform 1 from staff where id=worker for share;
if not exists(select from slots(worker,service,(at_time at time zone 'America/Santo_Domingo')::date) where slot=at_time) then raise exception 'Horario no disponible'; end if;
end if;
end if;
insert into tickets(customer,shop,person,item,kind,starts,ends,amount,qty,note) values(auth.uid(),i.shop,worker,service,k,at_time,at_time+i.minutes*interval '1 minute',i.price*units,units,instructions) returning * into t;
return t;
end$$;
create function transition(receipt uuid, target text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare t tickets;
begin
select * into strict t from tickets where id=receipt for update;
if auth.uid() is null or not (owns(t.shop) or exists(select from staff where id=t.person and account=auth.uid()) or (t.customer=auth.uid() and target='Cancelado' and t.status='Confirmado')) then raise exception 'Sin permiso';end if;
if target is null or not ((t.status='Confirmado' and target in ('Cancelado','En curso')) or (t.status='En curso' and target='Completado')) then raise exception 'Cambio inválido';end if;
if target='Cancelado' and t.kind='Pedido' then update items set stock=stock+t.qty where id=t.item; end if;
update tickets set status=target where id=receipt;
end$$;
create function queue_size(s uuid) returns bigint language sql stable security definer set search_path=public,pg_temp as $$select count(*) from tickets where shop=s and kind='Turno' and status='Confirmado'$$;
revoke execute on function submit(uuid,uuid,timestamptz,int,text),transition(uuid,text) from public,anon;
grant execute on function submit(uuid,uuid,timestamptz,int,text),transition(uuid,text) to authenticated;
grant execute on function slots(uuid,uuid,date),queue_size(uuid),owns(uuid) to anon,authenticated;
do $$begin if exists(select from pg_publication where pubname='supabase_realtime') then alter publication supabase_realtime add table tickets,items; end if;end$$;
