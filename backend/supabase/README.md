# ORCHARDS backend (Supabase)

Project ref `sdundibebtmowdqmvqun`. These files are what was applied, in order. They are written to be re-runnable.

- `01` family membership, whole-family state, private photo bucket and row-level security
- `02` parent invites
- `03` automatic version history (every 6 hours, last 30) and restore
- `04` expiring share links for reports
- `05` delete cloud data / delete account
- `06` Module 1 (Goal Planner OS) in its own tables, written by `orchard_sync_goal_planner`, read by `orchard_goal_overview`
- `07` Module 2 (Academic Command Center) tables, `orchard_sync_academic`, `orchard_academic_overview`
- `08` Module 3 (Knowledge & Learning OS) tables, `orchard_sync_learning`, `orchard_learning_overview`
- `09` Module 4 (Cognitive Growth Lab) tables, `orchard_sync_cognitive`, `orchard_cognitive_overview`
- `10` lossless per-record storage (`orchard_docs`) for every module so the tables can rebuild a device, prune of deleted children, and erase that clears all per-record tables
- `11` Module 5 (Routine & Discipline Hub) tables, `orchard_sync_routine`, `orchard_routine_overview`
- `12` Module 6 (Health Vault) tables, `orchard_sync_health`, `orchard_health_overview`
- `13` Module 7 (Nutrition & Growth Center) tables, `orchard_sync_nutrition`, `orchard_nutrition_overview`
- `14` step 1 of moving Module 1 onto its tables: version history also saves and restores the Module 1 records (`orchard_table_modules`, `orchard_restore_docs`)
- `15` step 2: a version number per module per child (`orchard_module_state`); writes based on an old version are refused (`orchard_store_docs`)
- step 3 (no SQL): once the record tables are verified to match, the family copy stops carrying Module 1 (`settings.tableModules`) and devices fill it from the tables (`hydrateState` in `cloud.js`)
- step 4 (no SQL): devices also watch the part version numbers (`checkModules`), so a change that lands in the tables after the family copy is still picked up, and an unsent local edit is never overwritten
- `16` Module 2 (Academic) moves onto its tables the same way as Module 1; restores only touch modules a saved version holds records for
- `17` Module 3 (Knowledge & Learning) moves onto its tables the same way
- `18` Module 4 (Cognitive Growth Lab) moves onto its tables the same way
- `19` Module 5 (Routine & Discipline) moves onto its tables the same way
- `20` Module 6 (Health & Wellbeing) moves onto its tables the same way
- `21` Module 7 (Nutrition) moves onto its tables the same way
- `22` Module 8 (Social Life & Friendship) gets its own tables (people, group projects, skills, peer-pressure scenarios, everything else as entries) with server totals
- `23` Module 8 (Social) moves onto its tables the same way as Modules 1 to 7
- `24` Module 9 (Character & Values) gets its own tables (kindness, service, gratitude, integrity, virtue reviews, everything else as entries) with server totals
- `25` Module 9 (Character & Values) moves onto its tables the same way as Modules 1 to 8
- `26` Module 10 (Financial Literacy) gets its own tables (allowance, savings goals, hustle, long-term fund, spending audit, everything else as entries) with server totals
- `27` Module 10 (Financial Literacy) moves onto its tables the same way as Modules 1 to 9
- `28` Module 11 (Memory & Legacy Vault) gets its own tables (bucket list, stories and traditions, time capsule, own words, milestone letters, everything else as entries) with server totals
- `29` Module 11 (Memory & Legacy Vault) moves onto its tables the same way as Modules 1 to 10
- `30` Module 12 (Parent-Child Review) gets its own tables (weekly, monthly, quarterly and annual reviews in one table, everything else as entries) with server totals
- `31` Module 12 (Parent-Child Review) moves onto its tables the same way as Modules 1 to 11
- `32` Module 13 (Talents & Interests) gets its own tables (activities, auditions, performances, mentors, achievement wall, everything else as entries) with server totals
- `33` Module 13 (Talents & Interests) moves onto its tables the same way as Modules 1 to 12
- `34` Module 14 (Life Stages & Family Essentials) gets its own tables (early milestones, digital incidents, careers, trips, identity documents without their numbers, everything else as entries) with server totals
- `35` Module 14 (Life Stages & Family Essentials) moves onto its tables the same way as Modules 1 to 13
- `36` Module 15 (Spiritual Development) gets its own tables (questions, practice, gatherings, rites and festivals, giving, everything else as entries) with server totals
- `37` Module 15 moves onto its tables the same way as Modules 1 to 14
- `38` Module 15 gets a table for Bible reading and verse memorisation (passages, reading plans, chapters read) with server totals
- `functions/adviser` the AI adviser edge function (needs the `ANTHROPIC_API_KEY` secret)
  (`orchard_adviser_usage` and `orchard_adviser_tick`, its daily counter, were applied separately: see the function's header comment.)

The app still saves the whole family as one record; modules are moved into their own tables one at a time.
