-- Module 5 (Routine & Discipline) joins Modules 1 to 4 as a module whose records live in the record tables.
create or replace function public.orchard_table_modules() returns text[] language sql immutable as $$ select array['monthly','annual','sprints','habits','milestones','academic','learning','cognitive','routine'] $$;
