-- Module 11 (Memory & Legacy Vault) joins Modules 1 to 10 as a module whose records live in the record tables.
create or replace function public.orchard_table_modules() returns text[] language sql immutable as $$ select array['monthly','annual','sprints','habits','milestones','academic','learning','cognitive','routine','health','nutrition','social','character','finance','memory'] $$;
