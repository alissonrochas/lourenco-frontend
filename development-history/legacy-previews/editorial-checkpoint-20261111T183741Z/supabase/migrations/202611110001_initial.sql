-- Migration proposta para Supabase; não executada no MVP.
create extension if not exists btree_gist;
create table public.barbershops (
 id uuid primary key default gen_random_uuid(), slug text not null unique,
 name text not null, timezone text not null default 'America/Bahia', theme jsonb not null default '{}'
);
create table public.tenant_members (
 tenant_id uuid not null references public.barbershops(id), user_id uuid not null references auth.users(id),
 role text not null check (role in ('owner','admin')), primary key (tenant_id,user_id)
);
create function public.is_tenant_member(target uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.tenant_members where tenant_id = target and user_id = auth.uid());
$$;
revoke all on function public.is_tenant_member(uuid) from public;
grant execute on function public.is_tenant_member(uuid) to authenticated;
create table public.professionals (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.barbershops(id),
 name text not null, active boolean not null default true, unique(tenant_id,id)
);
create table public.services (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.barbershops(id),
 name text not null, duration_minutes integer not null check(duration_minutes > 0),
 price_cents integer not null check(price_cents >= 0), active boolean not null default true, unique(tenant_id,id)
);
create table public.professional_services (
 tenant_id uuid not null, professional_id uuid not null, service_id uuid not null,
 primary key(tenant_id,professional_id,service_id),
 foreign key(tenant_id,professional_id) references public.professionals(tenant_id,id),
 foreign key(tenant_id,service_id) references public.services(tenant_id,id)
);
create table public.working_hours (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, professional_id uuid not null,
 weekday integer not null check(weekday between 0 and 6), starts_at time not null, ends_at time not null,
 check(starts_at < ends_at), foreign key(tenant_id,professional_id) references public.professionals(tenant_id,id)
);
create table public.schedule_exceptions (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, professional_id uuid not null,
 day date not null, closed boolean not null default true,
 unique(tenant_id,professional_id,day), unique(tenant_id,id),
 foreign key(tenant_id,professional_id) references public.professionals(tenant_id,id)
);
create table public.exception_windows (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, exception_id uuid not null,
 starts_at time not null, ends_at time not null, check(starts_at < ends_at),
 foreign key(tenant_id,exception_id) references public.schedule_exceptions(tenant_id,id)
);
create table public.calendar_entries (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, professional_id uuid not null,
 kind text not null check(kind in ('booking','block')),
 status text not null default 'active' check(status in ('active','cancelled')),
 starts_at timestamptz not null, ends_at timestamptz not null, check(starts_at < ends_at),
 unique(tenant_id,id), unique(tenant_id,id,professional_id),
 foreign key(tenant_id,professional_id) references public.professionals(tenant_id,id),
 exclude using gist (tenant_id with =, professional_id with =, tstzrange(starts_at,ends_at,'[)') with &&) where (status = 'active')
);
create table public.booking_details (
 tenant_id uuid not null, entry_id uuid primary key, professional_id uuid not null, service_id uuid not null,
 customer_name text not null, price_cents integer not null check(price_cents >= 0),
 foreign key(tenant_id,entry_id,professional_id) references public.calendar_entries(tenant_id,id,professional_id),
 foreign key(tenant_id,professional_id,service_id) references public.professional_services(tenant_id,professional_id,service_id)
);
-- Adesão de membros e criação de tenants ficam reservadas ao backend privilegiado.
alter table public.barbershops enable row level security;
create policy member_read on public.barbershops for select to authenticated using(public.is_tenant_member(id));
alter table public.tenant_members enable row level security;
create policy own_memberships on public.tenant_members for select to authenticated using(user_id = auth.uid());
do $$ declare tbl text; begin
 foreach tbl in array array['professionals','services','professional_services','working_hours','schedule_exceptions','exception_windows','calendar_entries','booking_details'] loop
 execute format('alter table public.%I enable row level security', tbl);
 execute format('create policy tenant_access on public.%I for all to authenticated using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id))',tbl);
 end loop;
end $$;
-- RPC de produção ainda necessária: validar expediente, exceções, kind booking,
-- duração, preço, profissional ativo e persistir entry/details em uma transação.
