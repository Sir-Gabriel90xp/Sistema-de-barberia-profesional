create table public.shipping (
 shop uuid primary key references public.shops,
 enabled boolean not null default false,
 fee numeric(10,2) not null default 0 check(fee between 0 and 100000),
 zone text not null check(length(trim(zone)) between 2 and 180)
);
alter table public.shipping enable row level security;
revoke all on public.shipping from public,anon,authenticated;
grant select on public.shipping to anon,authenticated;
grant insert,update on public.shipping to authenticated;
create policy shipping_read on public.shipping for select using(public.available(shop) or public.owns(shop));
create policy shipping_manage on public.shipping for all to authenticated using(public.owns(shop) and public.is_active()) with check(public.owns(shop) and public.is_active());

alter table public.tickets
 add column basket jsonb,
 add column request_id uuid,
 add column destination text,
 add column contact text,
 add column freight numeric(10,2) not null default 0,
 add column timeline jsonb not null default '[]';
create unique index checkout_once on public.tickets(customer,request_id) where request_id is not null;
create function private.track_order() returns trigger language plpgsql set search_path='' as $$
begin
 new.timeline:=new.timeline||jsonb_build_array(jsonb_build_object('status',new.status,'at',now()));
 return new;
end$$;
create trigger order_history before insert or update of status on public.tickets for each row when(new.kind='Pedido') execute function private.track_order();

create function public.checkout(business uuid, cart jsonb, reference uuid, expected numeric, address text default null, phone text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 buyer uuid:=auth.uid(); result uuid; total numeric:=0; count_units int:=0;
 delivery numeric:=0; line record; product public.items; snapshot jsonb:='[]';
begin
 if buyer is null or not public.is_active() or reference is null then raise exception 'Inicia sesión con una cuenta activa';end if;
 perform pg_advisory_xact_lock(hashtextextended(buyer::text||reference::text,0));
 select id into result from public.tickets where customer=buyer and request_id=reference;
 if found then return result;end if;
 if not public.available(business) or cart is null or jsonb_typeof(cart)<>'array' or jsonb_array_length(cart) not between 1 and 40 then raise exception 'Carrito inválido';end if;
 if address is not null then
   select fee into delivery from public.shipping where shop=business and enabled for share;
   if not found or length(trim(address)) not between 8 and 300 or phone is null or phone !~ '^[+]?[0-9]{10,15}$' then raise exception 'Revisa los datos de entrega y la cobertura';end if;
 elsif phone is not null then raise exception 'Falta la dirección';end if;
 for line in select * from jsonb_to_recordset(cart) as x(id uuid,qty int) order by id loop
   if line.qty is null or line.qty not between 1 and 99 or snapshot @> jsonb_build_array(jsonb_build_object('id',line.id)) then raise exception 'Cantidad inválida o artículo repetido';end if;
   update public.items set stock=stock-line.qty where id=line.id and shop=business and minutes=0 and stock>=line.qty returning * into product;
   if not found then raise exception 'Producto no disponible o inventario insuficiente';end if;
   snapshot:=snapshot||jsonb_build_array(jsonb_build_object('id',product.id,'name',product.name,'qty',line.qty,'price',product.price));
   total:=total+line.qty*product.price;
   count_units:=count_units+line.qty;
 end loop;
 if expected is distinct from total+delivery then raise exception 'El importe cambió. Actualiza el carrito antes de confirmar';end if;
 insert into public.tickets(customer,shop,kind,amount,qty,basket,request_id,destination,contact,freight)
 values(buyer,business,'Pedido',total+delivery,count_units,snapshot,reference,address,phone,delivery) returning id into result;
 return result;
end$$;
revoke all on function public.checkout(uuid,jsonb,uuid,numeric,text,text) from public,anon;
grant execute on function public.checkout(uuid,jsonb,uuid,numeric,text,text) to authenticated;

create or replace function public.transition(receipt uuid,target text) returns void language plpgsql security definer set search_path='' as $$
declare t public.tickets; l record; operator boolean;
begin
 select * into strict t from public.tickets where id=receipt for update;
 operator:=public.owns(t.shop) or public.assigned(t.person);
 if auth.uid() is null or not public.is_active() or not (operator or (t.customer=auth.uid() and target='Cancelado' and t.status='Confirmado')) then raise exception 'Sin permiso';end if;
 if target is null or not (
 (t.status='Confirmado' and target in ('Cancelado','En curso')) or
 (t.status='En curso' and t.basket is null and target='Completado') or
 (t.status='En curso' and t.basket is not null and target in ('Listo','Cancelado')) or
 (t.status='Listo' and target=case when t.destination is null then 'Completado' else 'En camino' end) or
 (t.status='En camino' and target='Completado')
 ) then raise exception 'Cambio inválido';end if;
 if target='Cancelado' and t.kind='Pedido' then
   if t.basket is null then update public.items set stock=stock+t.qty where id=t.item;
   else
    for l in select * from jsonb_to_recordset(t.basket) as x(id uuid,qty int) order by id loop
      update public.items set stock=stock+l.qty where id=l.id and shop=t.shop;
    end loop;
   end if;
 end if;
 update public.tickets set status=target where id=receipt;
end$$;
