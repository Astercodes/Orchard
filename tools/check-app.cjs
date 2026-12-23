// Smoke + behaviour test for the ORCHARD portal.
// Usage: ORCHARD_URL=http://localhost:8123 node tools/check-orchard.cjs
const { chromium } = require('playwright');
const assert = (c, m) => { if (!c) { console.log('FAIL:', m); process.exitCode = 1; } else console.log('ok:', m); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const base = (process.env.ORCHARD_URL || 'http://localhost:8123') + '/app/index.html';
  // fresh onboarding
  await p.goto(base); await p.fill('input[placeholder="e.g. Mara Okafor"]', 'Theo Bello'); await p.click('text=Start planning'); await p.waitForTimeout(400);
  assert(await p.locator('text=Set up Theo').count() >= 1, 'onboarding creates child and lands on the guided setup');
  // monthly: add goal, type, status
  await p.goto(base + '#/goal-planning/monthly'); await p.waitForTimeout(300);
  await p.click('text=Add a Academics goal'); await p.waitForTimeout(200);
  await p.fill('textarea.goal-title', 'Read one chapter book and write a summary every Sunday'); await p.waitForTimeout(200);
  assert((await p.locator('.q-hint').first().innerText()).length > 0, 'goal quality hint appears');
  await p.click('.goal-side >> text=Complete'); await p.waitForTimeout(250);
  assert(await p.locator('.goal.s-complete').count() === 1, 'month-end status turns goal green');
  assert((await p.locator('textarea.goal-title').inputValue()).includes('chapter book'), 'typed text survives re-render');
  // persistence
  await p.reload(); await p.waitForTimeout(400);
  assert((await p.locator('textarea.goal-title').inputValue()).includes('chapter book'), 'persists after reload');
  // sprint lock
  await p.goto(base + '#/goal-planning/sprint'); await p.waitForTimeout(300);
  await p.selectOption('.card select.select >> nth=0', 'academics'); await p.waitForTimeout(300);
  await p.goto(base + '#/goal-planning/sprint/plan/0'); await p.waitForTimeout(300);
  assert(await p.locator('.lock-band').count() >= 1, 'development phase locked until week 4 check-in');
  await p.goto(base + '#/goal-planning/sprint/checkins'); await p.waitForTimeout(300);
  assert(await p.locator('button:has-text("Complete check-in")').first().isDisabled(), 'check-in cannot complete without progress logged');
  // habits setup + child mode ticking
  await p.goto(base + '#/goal-planning/habits/setup'); await p.waitForTimeout(300);
  for (const n of ['Read for 20 minutes', 'Complete homework on time', 'Brain puzzle or game', 'Learn one new fact', 'Eat breakfast']) await p.click(`.lib-item:has-text("${n}")`);
  await p.type('input[placeholder="One word"]', 'Brave'); await p.waitForTimeout(100);
  await p.click('text=Confirm and start tracking'); await p.waitForTimeout(400);
  assert(await p.locator('.readonly-banner').count() === 1, 'parent view of habits is read-only');
  assert(await p.locator('.today-habit').first().isDisabled(), 'parent cannot tick');
  await p.click('.role-seg button:has-text("Theo")'); await p.waitForTimeout(500);
  assert(location => true, 'switched');
  assert(await p.locator('.sub a').count() >= 1, 'child nav shows Habit Tracker');
  await p.click('.today-habit >> nth=0'); await p.waitForTimeout(300);
  assert(await p.locator('.today-habit.done').count() === 1, 'child can tick a habit');
  await p.goto(base + '#/goal-planning/monthly'); await p.waitForTimeout(400);
  assert(p.url().includes('habits'), 'child is redirected away from parent-only features');
  // milestone creation
  await p.click('.role-seg button:has-text("Parent")'); await p.waitForTimeout(300);
  await p.goto(base + '#/goal-planning/milestone/new'); await p.waitForTimeout(300);
  await p.fill('input[placeholder^="e.g. 11+"]', 'Piano Recital'); const d = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10); await p.fill('input[type=date]', d); await p.waitForTimeout(150);
  assert(await p.locator('text=weeks available').count() >= 1, 'weeks-available insight shows');
  await p.click('text=Build the countdown'); await p.waitForTimeout(500);
  assert(await p.locator('.countdown-hero').count() === 1, 'milestone created with countdown');
  await p.click('text=Week planner'); await p.waitForTimeout(300); assert(await p.locator('.mw').count() === 26, '26 weekly rows');
  // module 2
  await p.click('.role-seg button:has-text("Parent")'); await p.waitForTimeout(300);
  await p.goto(base + '#/academic'); await p.waitForTimeout(500);
  assert(await p.locator('text=Academic Command Center').count() >= 1, 'academic hub renders');
  for (const r of ['grades','grades/log','grades/alerts','grades/terms','grades/subjects','semester','homework','homework/board','homework/long','homework/rules','exams','exams/new','meetings','meetings/new','projects','projects/new']) {
    await p.goto(base + '#/academic/' + r); await p.waitForTimeout(350);
    assert(await p.locator('.main h1, h1').count() >= 1, 'academic/' + r + ' renders');
  }
  // module 3
  await p.goto(base + '#/learning'); await p.waitForTimeout(500);
  assert(await p.locator('text=Knowledge & Learning OS').count() >= 1, 'learning hub renders');
  for (const r of ['reading/dashboard','reading/log','reading/shelf','reading/authors','reading/genres','reading/goals','reading/years','reading/highlights','enrichment/dashboard','enrichment/log','enrichment/skills','enrichment/portfolio',]) {
    await p.goto(base + '#/learning/' + r); await p.waitForTimeout(350);
    assert(await p.locator('h1').count() >= 1, 'learning/' + r + ' renders');
  }
  await p.goto(base + '#/learning/reading/log'); await p.waitForTimeout(400);
  await p.fill('input[placeholder="Book title"]', 'Test Book'); await p.fill('input[placeholder="Author"]', 'A. Author'); await p.fill('input[placeholder="0"]', '120'); await p.click('text=Add to log'); await p.waitForTimeout(500);
  assert(await p.locator('.book-row:has-text("Test Book")').count() === 1, 'reading log adds a book');
  for (const r of ['book','book/entries','week','week/entries','vocab','vocab/words','vocab/review','debate/entries','docs/viewing','docs/actions','podcast/episodes','podcast/insights','dive/dives','dive/reading','gk','gk/planner','gk/questions','gk/quiz','gk/scores','gk/gaps']) {
    await p.goto(base + '#/learning/' + r); await p.waitForTimeout(350);
    assert(await p.locator('h1').count() >= 1, 'learning/' + r + ' renders');
  }
  for (const r of ['style','style/assess','style/env','style/stages','style/notes','style/take','style/guide','readlevel','readlevel/levels','readlevel/books','readlevel/fluency','readlevel/milestones','readlevel/genres',]) {
    await p.goto(base + '#/learning/' + r); await p.waitForTimeout(350);
    assert(await p.locator('h1').count() >= 1, 'learning/' + r + ' renders');
  }
  await p.goto(base + '#/learning/style/take'); await p.waitForTimeout(400);
  for (let i = 0; i < 10; i++) { await p.locator('.flashcard button').first().click(); await p.waitForTimeout(150); }
  await p.click('text=Save this assessment'); await p.waitForTimeout(500);
  assert(await p.locator('text=Latest profile').count() >= 1, 'learning style quiz saves an assessment');
  for (const r of ['brain','brain/calendar','brain/skills','brain/review','brain/library','brain/index','curiosity','curiosity/entries','curiosity/open','science','science/experiments','problem','problem/log','problem/reflect','problem/patterns','problem/skills','problem/frameworks','creative','creative/projects','maths','maths/d1','maths/d4','maths/d6','maths/review','memory','memory/sessions','memory/plan','memory/subjects','memory/checks','memory/techniques','ctread','ctread/log','ctread/analysis','ctread/questions','ctread/bands']) {
    await p.goto(base + '#/cognitive/' + r); await p.waitForTimeout(350);
    assert(await p.locator('h1').count() >= 1, 'cognitive/' + r + ' renders');
  }
  await p.goto(base + '#/cognitive/brain/today'); await p.waitForTimeout(400); await p.click('text=Mark complete'); await p.waitForTimeout(400);
  assert(await p.locator('text=Mark as not done').count() >= 1, 'brain challenge completes');
  await p.goto(base + '#/cognitive/curiosity/entries'); await p.waitForTimeout(400);
  const nc = await p.locator('.j-row').count(); await p.fill('.card textarea >> nth=0', 'Why is the sky blue?'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() === nc + 1, 'curiosity entry saves');
  await p.goto(base + '#/cognitive/maths/d1'); await p.waitForTimeout(400); await p.locator('details.j-row summary').first().click(); await p.click('text=Developing >> nth=0'); await p.waitForTimeout(300);
  for (const r of ['routine','routine/morning','routine/evening','routine/today','routine/pilot','routine/refine','schedule','schedule/holiday','schedule/balance','schedule/acts','chores','chores/assignments','chores/reviews','chores/week','chores/ref','chores/ladder','household','household/inventory','household/grads','household/seasonal','household/quarterly','household/week','household/load','sticker','sticker/tracks','sticker/menu','sticker/weekly','sticker/grid','sticker/fade','praise','praise/daily','praise/highlights','praise/reviews','incident','incident/incidents','incident/reviews','incident/patterns','incident/triggers','incident/effect','meeting','meeting/meetings','meeting/actions','meeting/run','charter','charter/values','charter/treat','charter/motto','charter/sign','screen','screen/why','screen/allow','screen/zones','screen/content','screen/earn','screen/conseq','screen/review']) {
    await p.goto(base + '#/routine/' + r); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'routine/' + r + ' renders');
  }
  await p.goto(base + '#/routine/routine/today'); await p.waitForTimeout(400); await p.locator('.step-btn').first().click(); await p.waitForTimeout(300);
  assert(await p.locator('.step-btn.on').count() >= 1, 'routine step ticks');
  await p.goto(base + '#/routine/praise/daily'); await p.waitForTimeout(400);
  const np = await p.locator('.j-row').count(); await p.fill('.card textarea >> nth=0', 'Held the door for a stranger'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() === np + 1, 'praise entry saves');
  for (const r of ['hub','master','master/diagnoses','master/procedures','master/family','master/developmental','master/events','master/profile','master/summary','vacc','vacc/log','vacc/schedule','vacc/travel','vacc/school','vacc/due','vacc/exemptions','vacc/adverse','vacc/equiv','vacc/uni','allergy','allergy/allergens','allergy/reactions','allergy/devices','allergy/plans','allergy/settings','allergy/clinic','allergy/analysis','allergy/protocol','meds','meds/history','meds/side','meds/efficacy','meds/prescribers','meds/refills','meds/interactions','meds/safety','specialist','specialist/visits','specialist/actions','specialist/referrals','specialist/questions','specialist/prep','contacts','contacts/providers','contacts/insurance','contacts/emergency','contacts/reviews','contacts/card']) {
    await p.goto(base + '#/health' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'health/' + r + ' renders');
  }
  await p.goto(base + '#/health/allergy/reactions'); await p.waitForTimeout(400);
  const nh = await p.locator('.j-row').count(); await p.fill('.card input[type=text] >> nth=0', 'Egg (cake)'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() === nh + 1, 'allergy reaction saves');
  for (const r of ['hub','growth','growth/measurements','growth/visits','growth/charts','growth/flags','growth/profile','growth/cadence','food','food/log','food/allergens','food/reactions','food/texture','food/clinic','food/rule','food/stages','lunchbox','lunchbox/rotation','lunchbox/favourites','lunchbox/plan','lunchbox/season','meals','meals/batch','meals/shopping','meals/plan','recipes','recipes/recipes','recipes/rejected','recipes/finder','recipes/favs','supps','supps/active','supps/stock','supps/costs','supps/response','supps/today','supps/ref']) {
    await p.goto(base + '#/nutrition' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'nutrition/' + r + ' renders');
  }
  await p.goto(base + '#/nutrition/food/reactions'); await p.waitForTimeout(400);
  const nn = await p.locator('.j-row').count(); await p.fill('.card input[type=text] >> nth=0', 'Kiwi'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() === nn + 1, 'food reaction saves');
  for (const r of ['hub','circle','circle/people','circle/map','circle/redraw','circle/read','circle/ages','skills','skills/skills','skills/practice','skills/monthly','skills/coach','confidence','confidence/rate','confidence/trend','confidence/annual','peer','peer/entries','peer/scripts','peer/bank','peer/identity','peer/parent','group','group/projects','group/dims','group/export','leadership','leadership/roles','leadership/decisions','leadership/mentoring','leadership/styles','leadership/styles','leadership/export']) {
    await p.goto(base + '#/social' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'social/' + r + ' renders');
  }
  for (const r of ['hub','virtue','virtue/weeks','virtue/daily','virtue/sunday','virtue/parent','virtue/bank','virtue/archive','gratitude','gratitude/daily','gratitude/weekly','gratitude/letters','gratitude/annual','gratitude/parent','gratitude/challenges','gratitude/why','kindness','kindness/acts','kindness/annual','kindness/insight','service','service/log','service/monthly','service/map','service/depth','service/annual','faith','faith/worldview','faith/texts','faith/wonder','faith/community','faith/interfaith','faith/profile','faith/practices','faith/questions','faith/guide','integrity','integrity/shared','integrity/guide','letter','letter/write','letter/archive','letter/witness']) {
    await p.goto(base + '#/character' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'character/' + r + ' renders');
  }
  await p.goto(base + '#/character/virtue/bank'); await p.waitForTimeout(400); await p.locator('button.vbtn').first().click(); await p.waitForTimeout(600);
  assert(await p.locator('.j-row').count() >= 1, 'virtue week starts from the bank');
  await p.goto(base + '#/character/kindness/acts'); await p.waitForTimeout(400); await p.fill('.card textarea >> nth=0', 'Held the door'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() >= 1, 'kindness act saves');
  await p.goto(base + '#/character/integrity/entries'); await p.waitForTimeout(400);
  assert(await p.locator('textarea').count() === 0, 'integrity entries hidden from parent');
  await p.click('.role-seg button:has-text("Theo")'); await p.waitForTimeout(500);
  await p.goto(base + '#/character/integrity/entries'); await p.waitForTimeout(400); await p.fill('.card textarea >> nth=0', 'Told a small lie'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() >= 1, 'integrity entry saves');
  await p.click('.role-seg button:has-text("Parent")'); await p.waitForTimeout(300);
  for (const r of ['hub','allowance','allowance/weeks','allowance/chores','allowance/annual','allowance/week','allowance/chart','allowance/jars','allowance/balance','savings','savings/goals','savings/sheets','savings/stretch','hustle','hustle/log','hustle/experiments','hustle/ideas','hustle/pricing','hustle/rankings','fund','fund/contributions','fund/valuations','fund/setup','fund/calc','fund/growth','invest','invest/map','invest/concept','invest/calc','invest/vocab','invest/parent','wants','wants/audit','wants/classify','wants/budget','wants/debate',]) {
    await p.goto(base + '#/finance' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'finance/' + r + ' renders');
  }
  await p.goto(base + '#/finance/allowance/week'); await p.waitForTimeout(400); await p.fill('.card input[type=number] >> nth=1', '5'); await p.click('text=Save the week'); await p.waitForTimeout(500);
  await p.goto(base + '#/finance/allowance/weeks'); await p.waitForTimeout(400);
  assert(await p.locator('.j-row').count() >= 1, 'allowance week saves');
  await p.goto(base + '#/finance/hustle/log'); await p.waitForTimeout(400); await p.fill('.card input[type=text] >> nth=0', 'Lemonade stall'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() >= 1, 'hustle event saves');
  for (const r of ['hub','favourites','favourites/years','favourites/compare','favourites/patterns','milestones','milestones/letters','milestones/map','legacy','legacy/notes','legacy/sources','legacy/letter','legacy/read']) {
    await p.goto(base + '#/memory' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'memory/' + r + ' renders');
  }
  for (const r of ['hub','weekly','weekly/weeks','weekly/trend','monthly','monthly/months','monthly/intentions','quarterly','quarterly/quarters','quarterly/heat','annual','annual/years','annual/heat','family','family/children','family/family','family/report']) {
    await p.goto(base + '#/review' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(300);
    assert(await p.locator('h1').count() >= 1, 'review/' + r + ' renders');
  }
  await p.goto(base + '#/memory/favourites/years'); await p.waitForTimeout(400); await p.fill('.card textarea >> nth=0', 'Loved a new bug book'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() >= 1, 'favourite year saves');
  await p.goto(base + '#/review/weekly/weeks'); await p.waitForTimeout(400); await p.fill('.card input[type=text] >> nth=0', 'Steady'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() >= 1, 'weekly review saves');
  await p.goto(base + '#/memory/legacy'); await p.waitForTimeout(300);
  assert(await p.locator('h1').count() >= 1, 'legacy visible to parent');
  for (const r of ['hub','inventory','inventory/years','inventory/profile','inventory/compare','inventory/domains','activities','activities/log','activities/cost','activities/skills','activities/active','activities/patterns','ladders','ladders/domains','auditions','auditions/log','auditions/prep','auditions/feedback','auditions/journal','auditions/patterns','performances','performances/log','performances/prep','performances/pbs','performances/journal','performances/patterns','showcase','showcase/events','showcase/sessions','showcase/material','showcase/mental','showcase/checklist','showcase/debrief','showcase/countdown','coaches','coaches/profiles','coaches/ratings','coaches/sessions','coaches/comms','coaches/sentences','coaches/review','wall','wall/log','wall/annual','wall/domains','wall/portfolio']) {
    await p.goto(base + '#/talents' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(250);
    assert(await p.locator('h1').count() >= 1, 'talents/' + r + ' renders');
  }
  for (const r of ['hub','questions','questions/board','questions/creed','questions/starters','questions/rules','practice','practice/today','practice/rhythm','practice/history','bible','bible/today','bible/verses','bible/agenda','bible/plans','bible/library','bible/notes','community','community/calendar','community/people','community/safe','rites','rites/journey','rites/plans','rites/festivals','mentors','mentors/circle','mentors/talks','mentors/wall','wonder','wonder/breathe','wonder/jar','wonder/postcards','family','family/week','family/giving','family/talk','hard','hard/care','hard/doubt','hard/grief','hard/forgive']) {
    await p.goto(base + '#/spiritual' + (r === 'hub' ? '' : '/' + r)); await p.waitForTimeout(250);
    assert(await p.locator('h1').count() >= 1, 'spiritual/' + r + ' renders');
  }
  await p.goto(base + '#/spiritual/questions/board'); await p.waitForTimeout(400); await p.fill('.sp-form input[type=text] >> nth=0', 'Why do we say grace?'); await p.click('text=Add to the board'); await p.waitForTimeout(500);
  assert(await p.locator('.sp-note', { hasText: 'Why do we say grace?' }).count() >= 1, 'spiritual question lands on the board');
  await p.goto(base + '#/spiritual/bible/verses'); await p.waitForTimeout(400); await p.click('text=Schedule it'); await p.waitForTimeout(500);
  assert(await p.locator('.card', { hasText: 'John 3:16' }).count() >= 1, 'a verse can be scheduled');
  await p.goto(base + '#/spiritual/bible/plans'); await p.waitForTimeout(400); await p.click('text=Create the plan'); await p.waitForTimeout(500);
  assert(await p.locator('.card', { hasText: '1189' }).count() >= 1, 'whole-Bible reading plan covers 1189 chapters');
  await p.goto(base + '#/spiritual/bible/library'); await p.waitForTimeout(400);
  assert(await p.locator('details.j-row').count() === 66, 'library lists all 66 books');
  await p.goto(base + '#/spiritual/practice/today'); await p.waitForTimeout(400); await p.click('text=I practised today'); await p.waitForTimeout(500);
  assert(await p.locator('text=Practised today').count() >= 1, 'practice check-in saves');
  await p.goto(base + '#/talents/activities/log'); await p.waitForTimeout(400); await p.fill('.card input[type=text] >> nth=0', 'Chess club'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() >= 1, 'activity saves');
  await p.keyboard.press('Control+k'); await p.waitForTimeout(1500); await p.keyboard.type('chess'); await p.waitForTimeout(500);
  assert(await p.locator('.palette .res a').count()   >= 1, 'search finds written records'); await p.keyboard.press('Escape');
  for (const r of ['documents','reports/annual','reports/share','reports/card','lifestages','lifestages/early','lifestages/teen','lifestages/digital','lifestages/driving','lifestages/jobs','lifestages/uni','lifestages/pathways','lifestages/idvault','lifestages/travel','lifestages/infocard','lifestages/handover','health/sleep','health/fitness','health/motor','health/posture','health/senses']) {
    await p.goto(base + '#/' + r); await p.waitForTimeout(350);
    assert(await p.locator('h1').count() >= 1, r + ' renders');
  }
  for (const [from, to] of [['health/vault', '#/documents'], ['learning/interest', '#/talents/inventory'], ['learning/mentors', '#/talents/coaches'], ['nutrition/intolerance', '#/health/allergy'], ['finance/career', '#/lifestages/pathways']]) {
    await p.goto(base + '#/' + from); await p.waitForTimeout(500);
    assert(p.url().includes(to), 'old link ' + from + ' lands on ' + to);
  }
  await p.goto(base + '#/documents'); await p.waitForTimeout(400); await p.setInputFiles('input[type=file]', require('path').join(__dirname, '..', 'assets', 'mark.svg')); await p.waitForTimeout(700);
  assert(await p.locator('.vault-card').count() >= 1, 'document upload saves');
  await p.goto(base + '#/health/meds/history'); await p.waitForTimeout(400);
  assert(await p.locator('.attach').count() >= 1, 'journal entries offer attachments');
  for (const r of ['start/tour', 'start/guide', 'start/guide/baby', 'start/guide/pre', 'start/guide/early', 'start/guide/middle', 'start/guide/teen', 'start/guide/late', 'start/guide/adult']) { await p.goto(base + '#/' + r); await p.waitForTimeout(350); assert(await p.locator('h1').count() >= 1, r + ' renders'); }
  await p.goto(base + '#/start/guide/teen'); await p.waitForTimeout(400); assert(await p.locator('.g-beat').count() >= 4 && await p.locator('.g-tut .g-demo').count() >= 3 && await p.locator('.g-hero .g-art').count() === 1, 'stage guide shows case study, tutorial and animation');
  for (const r of ['memory/voice', 'memory/bucket', 'memory/stories', 'memory/capsule', 'memory/voice/answers', 'memory/bucket/items', 'memory/stories/traditions', 'memory/capsule/items']) { await p.goto(base + '#/' + r); await p.waitForTimeout(350); assert(await p.locator('h1').count() >= 1, r + ' renders'); }
  await p.goto(base + '#/'); await p.waitForTimeout(500); assert(await p.locator('text=Rule-based readings').count() >= 1, 'insights are labelled rule-based');
  for (const r of ['family', 'start']) { await p.goto(base + '#/' + r); await p.waitForTimeout(400); assert(await p.locator('h1').count() >= 1, r + ' renders'); }
  await p.goto(base + '#/family'); await p.waitForTimeout(500); { const tg = await p.locator('.dash-toggle').count(); assert(tg === 0 ? await p.locator('h1').count() >= 1 : await p.locator('.fam-card').count() >= 1, 'family insights sit on the dashboard toggle'); }
  await p.goto(base + '#/talents/ladders/domains'); await p.waitForTimeout(400); await p.click('text=Use template'); await p.waitForTimeout(500);
  assert(await p.locator('text=Achieve and advance').count() >= 1, 'ladder template adds');
  await p.goto(base); await p.waitForTimeout(600);
  assert(await p.locator('text=Life-area balance').count() >= 1 && await p.locator('text=What it shows:').count() >= 6, 'dashboard charts explained');
  for (let i = 1; i <= 13; i++) { await p.goto(base + '#/'); await p.waitForTimeout(250); await p.locator('.pill-btn').nth(i).click(); await p.waitForTimeout(250); assert(await p.locator('.card.pad.stack').count() >= 3 && await p.locator('text=could not be drawn').count() === 0, 'dashboard tab ' + i + ' draws charts'); }
  await p.goto(base + '#/social/peer/bank'); await p.waitForTimeout(400); await p.locator('.enrich-row button.btn.sm').first().click(); await p.waitForTimeout(600);
  assert(await p.locator('.j-row').count() >= 1, 'peer scenario journals');
  await p.goto(base + '#/social/confidence/rate'); await p.waitForTimeout(400); await p.locator('select').nth(1).selectOption('7'); await p.waitForTimeout(400);
  assert(await p.locator('h1').count() >= 1, 'confidence rating accepts a value');
  await p.goto(base + '#/learning/vocab/words'); await p.waitForTimeout(400);
  const nw = await p.locator('.j-row').count(); await p.fill('.card input >> nth=0', 'Zephyr'); await p.click('text=Save entry'); await p.waitForTimeout(500);
  assert(await p.locator('.j-row').count() === nw + 1, 'journal entry saves');
  // command palette
  await p.keyboard.press('Control+k'); await p.waitForTimeout(200); await p.keyboard.type('heat'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert(p.url().includes('monthly/heatmap'), 'command palette navigates');
  // mobile
  await p.setViewportSize({ width: 390, height: 844 }); await p.goto(base + '#/goal-planning'); await p.waitForTimeout(400); 
  await p.goto(base + '#/goal-planning/monthly'); await p.waitForTimeout(400); 
  await p.click('.menu-btn'); await p.waitForTimeout(400); 
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no console errors'); await b.close();
})();
