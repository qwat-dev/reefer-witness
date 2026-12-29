-- The details now include the references and documents of the shipment.
alter table public.saved_cases drop constraint saved_cases_details_check;
alter table public.saved_cases add constraint saved_cases_details_check
  check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 16384);
