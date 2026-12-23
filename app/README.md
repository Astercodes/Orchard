# ORCHARD parent portal

Self-contained parent app served at `/app/`. Separate from the existing `/portal/` sign-in; no existing file content was changed.

- No build step: static HTML + ES modules, served as-is (Vercel static).
- Hash routing (`#/goal-planning/monthly`), so no rewrites are needed.
- State lives in `localStorage` behind an adapter (`js/lib/store.js`). Swap `setAdapter()` for an API/DB later.
- Open `/app/` and choose "Explore with a sample family" to see every feature populated.

## Module 1: Goal Planner OS (live)
Monthly Goal Sheet, Annual Goal Planner, 90-Day Sprint Planner, Habit Tracker, Milestone Countdown.
Each feature is one file in `js/modules/goal-planning/` and is registered in `js/modules/registry.js`.
Modules 2 to 12 are listed as "Soon". To add the next one, add its features to the registry.

## Life areas
Defined once in `js/data/areas.js` (the 10 areas from the Platform Reference). The source workbooks
differ slightly (Health/Habits/Talent vs Wellbeing/Knowledge/Creativity); edit that one list to change them everywhere.

## Test
```
python3 -m http.server 8123 &
node tools/check-app.cjs
```
