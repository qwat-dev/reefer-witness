-- A saved case keeps the original files. The database, not the browser, computes the fingerprints
-- and the date, and nobody is granted UPDATE: a saved case can be deleted, never changed.
create table public.saved_cases (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  details jsonb not null check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 4096),
  cargo_csv text not null check (octet_length(cargo_csv) between 1 and 2097152),
  container_csv text check (octet_length(container_csv) between 1 and 2097152),
  cargo_sha256 text not null,
  container_sha256 text,
  sealed_at timestamptz not null
);

create index saved_cases_owner_idx on public.saved_cases (owner_id, sealed_at desc);

create function public.seal_saved_case() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.saved_cases where owner_id = new.owner_id) >= 20 then
    raise exception 'saved_cases_limit' using errcode = 'P0001';
  end if;
  new.cargo_sha256 := encode(sha256(convert_to(new.cargo_csv, 'UTF8')), 'hex');
  new.container_sha256 := encode(sha256(convert_to(new.container_csv, 'UTF8')), 'hex');
  new.sealed_at := now();
  return new;
end;
$$;

create trigger seal_before_insert before insert on public.saved_cases
  for each row execute function public.seal_saved_case();

alter table public.saved_cases enable row level security;

create policy "saved_cases_select_own" on public.saved_cases for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "saved_cases_insert_own" on public.saved_cases for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "saved_cases_delete_own" on public.saved_cases for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, delete on public.saved_cases to authenticated;
-- The owner, the fingerprints and the date are not writable by the client.
grant insert (name, details, cargo_csv, container_csv) on public.saved_cases to authenticated;
