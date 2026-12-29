-- A link now opens only for the person it was made for: they sign in with a PIN sent to that address.
-- Links made before this have no recipient, so they stop opening and their owner makes a new one.
alter table public.case_shares add column recipient text;
alter table public.case_shares add constraint case_shares_recipient_check check (
  recipient is not null and char_length(recipient) <= 254 and recipient = lower(btrim(recipient)) and recipient ~ '^[^@\s]+@[^@\s]+$'
) not valid;
grant insert (recipient) on public.case_shares to authenticated;

-- Same answer as before, or nothing: an unknown, expired or disabled link and the wrong address look the same.
create or replace function public.shared_case(share_token uuid)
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
  where s.token = share_token and s.expires_at > now()
    and (
      s.owner_id = (select auth.uid())
      or (s.recipient = lower((select auth.jwt()) ->> 'email') and ((select auth.jwt()) ->> 'email_verified')::boolean)
    );
$$;
