-- One account must not fill the database for everyone, nor pass its limit by saving many cases at once.
create or replace function public.seal_saved_case() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  saved_count bigint;
  saved_bytes bigint;
begin
  -- Saves of the same owner wait for each other, so the count below is exact.
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id, 0));
  select count(*), coalesce(sum(octet_length(cargo_csv) + coalesce(octet_length(container_csv), 0)), 0)
    into saved_count, saved_bytes
    from public.saved_cases where owner_id = new.owner_id;
  if saved_count >= 20 or saved_bytes + octet_length(new.cargo_csv) + coalesce(octet_length(new.container_csv), 0) > 20971520 then
    raise exception 'saved_cases_limit' using errcode = 'P0001';
  end if;
  new.cargo_sha256 := encode(sha256(convert_to(new.cargo_csv, 'UTF8')), 'hex');
  new.container_sha256 := encode(sha256(convert_to(new.container_csv, 'UTF8')), 'hex');
  new.sealed_at := now();
  return new;
end;
$$;
