-- Only the database operator can issue a one-time invitation.
create table private.admin_invitation(
 email text primary key check (email=lower(email)),
 valid_until timestamptz not null default now()+interval '14 days'
);
alter table private.admin_invitation enable row level security;
revoke all on private.admin_invitation from public,anon,authenticated;
create function private.accept_admin() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.email_confirmed_at is not null and new.email is not null then
  delete from private.admin_invitation where email=lower(new.email) and valid_until>now();
  if found then
    insert into public.accounts(id,role) values(new.id,'admin')
    on conflict(id) do update set role='admin' where public.accounts.enabled;
  end if;
 end if;
 return new;
end$$;
revoke all on function private.accept_admin() from public,anon,authenticated;
create trigger cercago_verified_admin after insert or update of email_confirmed_at on auth.users
for each row execute function private.accept_admin();
