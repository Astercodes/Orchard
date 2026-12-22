-- Module 3 (Knowledge & Learning OS) joins Modules 1 and 2 as a module whose records live in the record tables.
create or replace function public.orchard_table_modules() returns text[] language sql immutable as $$ select array['monthly','annual','sprints','habits','milestones','academic','learning'] $$;
