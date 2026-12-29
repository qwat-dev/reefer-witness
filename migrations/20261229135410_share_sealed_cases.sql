-- A link to one sealed case, for people without an account. The owner can delete it at any time.
create table public.case_shares (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null unique references public.saved_cases(id) on delete cascade,
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  -- Random and never derived from the case: whoever has it can read that case.
  token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default now() + interval '90 days'
);

create index case_shares_owner_idx on public.case_shares (owner_id);

alter table public.case_shares enable row level security;

create policy "case_shares_select_own" on public.case_shares for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "case_shares_insert_own" on public.case_shares for insert
  to authenticated with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.saved_cases c where c.id = case_id and c.owner_id = (select auth.uid()))
  );
create policy "case_shares_delete_own" on public.case_shares for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, delete on public.case_shares to authenticated;
-- The token and the expiry are not writable by the client.
grant insert (case_id) on public.case_shares to authenticated;

-- Definer, because a visitor has no access to the tables. It answers only for one exact, unexpired token,
-- and never says who owns the case.
create function public.shared_case(share_token uuid)
returns table (
  name text, sealed_at timestamptz, expires_at timestamptz, details jsonb,
  cargo_csv text, container_csv text, cargo_sha256 text, container_sha256 text
)
language sql stable security definer
set search_path = ''
as $$
  select c.name, c.sealed_at, s.expires_at, c.details, c.cargo_csv, c.container_csv, c.cargo_sha256, c.container_sha256
  from public.case_shares s
  join public.saved_cases c on c.id = s.case_id
  where s.token = share_token and s.expires_at > now();
$$;
revoke execute on function public.shared_case(uuid) from public;
grant execute on function public.shared_case(uuid) to anon, authenticated;
