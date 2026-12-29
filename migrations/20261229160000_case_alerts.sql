-- The alerts of a saved case, so its owner can search by them. The browser computes them from the sealed files.
-- They stay out of "details" and of shared_case(): a link must not show the owner's own assessment.
alter table public.saved_cases add column alerts text[];
alter table public.saved_cases add constraint saved_cases_alerts_check
  check (alerts <@ array['temperature', 'delay', 'sensors', 'data']::text[] and cardinality(alerts) <= 4);
grant insert (alerts) on public.saved_cases to authenticated;
