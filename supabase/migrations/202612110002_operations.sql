-- Expose only the current user's membership in the public directory.
revoke select on shops,staff from anon,authenticated;
grant select(id,name,address,city,phone) on shops to anon,authenticated;
grant select(id,shop,name,days,opens,closes) on staff to anon,authenticated;
create view directory as select id,name,address,city,phone,case when owner_id=auth.uid() then owner_id end owner_id from shops;
create view professionals as select id,name,shop,days,opens,closes,case when account=auth.uid() then account end account from staff;
revoke all on directory,professionals from public,anon,authenticated;
grant select on directory,professionals to anon,authenticated;
create function assigned(w uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$select exists(select from staff where id=w and account=auth.uid())$$;
drop policy receipt on tickets;
create policy receipt on tickets for select using(customer=auth.uid() or owns(shop) or assigned(person));

create table cash_receipts(ticket uuid primary key references tickets,shop uuid not null references shops,amount numeric(14,2) not null,paid_at timestamptz not null default now(),cashier uuid not null references auth.users);
alter table cash_receipts enable row level security;
revoke all on cash_receipts from public,anon,authenticated;
grant select on cash_receipts to authenticated;
create policy ledger on cash_receipts for select using(owns(shop));
create function collect(receipt uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
insert into cash_receipts(ticket,shop,amount,cashier)
select id,shop,amount,auth.uid() from tickets where id=receipt and status='Completado' and owns(shop);
if not found then raise exception 'Se requiere una operación completada y permiso de propietario';end if;
end$$;
create function replenish(product uuid, units int) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
update items set stock=stock+units where id=product and owns(shop) and minutes=0 and units between 1 and 10000;
if not found then raise exception 'Reposición inválida';end if;
end$$;
create function position_in_line(receipt uuid) returns bigint language sql stable security definer set search_path=public,pg_temp as $$
select (select count(*) from tickets other where other.shop=t.shop and other.status='Confirmado' and other.kind='Turno' and other.number<=t.number)
from tickets t where t.id=receipt and t.customer=auth.uid() and t.kind='Turno' and t.status='Confirmado'
$$;
revoke execute on function collect(uuid),replenish(uuid,int),position_in_line(uuid) from public,anon;
grant execute on function collect(uuid),replenish(uuid,int),position_in_line(uuid) to authenticated;
create schema if not exists private;
create table private.events(id bigint generated always as identity primary key, ticket uuid not null references public.tickets,status text not null,created timestamptz default now(),unique(ticket,status));
alter table private.events enable row level security;
revoke all on private.events from public,anon,authenticated;
create function private.record_event() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
insert into private.events(ticket,status) values(new.id,new.status);
return new;
end$$;
create trigger ticket_event after insert or update of status on tickets for each row execute function private.record_event();
