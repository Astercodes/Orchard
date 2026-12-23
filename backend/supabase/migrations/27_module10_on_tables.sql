-- Module 10 (Financial Literacy & Future Planning) joins Modules 1 to 9 as a module whose records live in the record tables.
create or replace function public.orchard_table_modules() returns text[] language sql immutable as $$ select array['monthly','annual','sprints','habits','milestones','academic','learning','cognitive','routine','health','nutrition','social','character','finance'] $$;
