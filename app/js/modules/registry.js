// Platform module registry. Add the next module here and it appears in the sidebar and router.
export const MODULES = [
  {
    id: 'goal-planning', n: 1, name: 'Goal Planner OS', live: true, blurb: 'The planning backbone of ORCHARD, where every other module gets its direction.',
    hub: () => import('./goal-planning/hub.js'),
    features: [
      { id: 'monthly', name: 'Monthly Goal Sheet', icon: 'calendar', color: '#F5781E', tags: ['Monthly', 'Core', '10 life areas'], blurb: 'Set 1 to 3 goals per life area, check in at mid-month, close with an honest verdict.', loader: () => import('./goal-planning/monthly.js') },
      { id: 'annual', name: 'Annual Goal Planner', icon: 'target', color: '#F52390', tags: ['Annual', 'Vision', 'Whole child'], blurb: 'Vision, a goal per life area, quarterly checkpoints, child\'s wishes and the year-end reflection.', loader: () => import('./goal-planning/annual.js') },
      { id: 'sprint', name: '90-Day Sprint Planner', icon: 'rocket', color: '#F94C5F', tags: ['Quarterly', '13 weeks', 'Concentrated'], blurb: 'Go deep on 1 to 3 areas for a quarter, in four phases with three built-in check-ins.', loader: () => import('./goal-planning/sprint.js') },
      { id: 'habits', name: 'Habit Tracker', icon: 'checkCircle', color: '#111114', tags: ['Daily', 'Child-owned', 'Identity'], blurb: 'The daily practice system the child owns: tap to tick, watch the colour fill.', loader: () => import('./goal-planning/habits.js'), childOk: true },
      { id: 'milestone', name: 'Milestone Countdown', icon: 'flag', color: '#F5781E', tags: ['Event-based', 'Backwards plan', 'Transitions'], blurb: 'Plan backwards from a date: 26 weeks, readiness scores, the day itself and the celebration.', loader: () => import('./goal-planning/milestone.js') },
    ],
  },
  {
    id: 'academic', n: 2, name: 'Academic Command Center', live: true, blurb: 'The complete intelligence system for a child\'s academic life: grades, homework, exams, teachers and projects.',
    features: [
      { id: 'grades', name: 'Grade Tracker', icon: 'activity', color: '#F5781E', tags: ['Weekly', 'All subjects', 'Predictive'], blurb: 'Every subject on one live dashboard with weighted averages, trend arrows and a green, amber, red alert system.', loader: () => import('./academic/grades.js') },
      { id: 'semester', name: 'Semester Goal Sheet', icon: 'target', color: '#F52390', tags: ['Per semester', 'Target grades', 'Broader goals'], blurb: 'Target grades, an action plan per subject, broader academic goals, and honest mid and end reviews.', loader: () => import('./academic/semester.js') },
      { id: 'homework', name: 'Homework Planner', icon: 'edit', color: '#F74C5E', childOk: true, tags: ['Daily', 'Child-owned', 'Ages 8+'], blurb: 'The child\'s weekly grid: tasks, priorities, day ticks, a priority board and long-term assignments.', loader: () => import('./academic/homework.js') },
      { id: 'exams', name: 'Exam Prep Calendar', icon: 'hourglass', color: '#F5781E', tags: ['Per exam', 'Backwards plan', '6 weeks'], blurb: 'Enter the exam date and subjects; ORCHARD builds the day-by-day revision plan and tracks confidence.', loader: () => import('./academic/exams.js') },
      { id: 'meetings', name: 'Parent-Teacher Notes', icon: 'message', color: '#F52390', tags: ['Per meeting', 'Advocacy', 'Timeline'], blurb: 'Prepare questions, rate eight dimensions, record targets and actions, and flag concerns until resolved.', loader: () => import('./academic/meetings.js') },
      { id: 'projects', name: 'School Project Planner', icon: 'layers', color: '#111114', childOk: true, tags: ['Per project', '4 phases', 'Timeline'], blurb: 'Research, plan, execute and review any school project, with materials, team roles and a Gantt timeline.', loader: () => import('./academic/projects.js') },
    ],
    hub: () => import('./academic/hub.js'),
  },
  {
    id: 'learning', n: 3, name: 'Knowledge & Learning OS', live: true, blurb: 'Intellectual life beyond the curriculum: interests, reading, enrichment, mentors and performance.',
    hub: () => import('./learning/hub.js'),
    features: [
      { id: 'interest', name: 'Interest Inventory', icon: 'compass', color: '#F52390', tags: ['Annual', '12 domains', 'Ages 5–18'], blurb: 'Map what your child is drawn to across 12 domains, age-adapted, then watch the pattern year on year.', loader: () => import('./learning/interest.js') },
      { id: 'reading', name: 'Annual Reading Tracker', icon: 'book', color: '#F5781E', childOk: true, tags: ['Ongoing', 'Genres', 'Literacy record'], blurb: 'Every book with rating and takeaway, a live dashboard, genre spread and a year-in-reading summary.', loader: () => import('./learning/reading.js') },
      { id: 'enrichment', name: 'Enrichment Tracker', icon: 'sparkles', color: '#F74C5E', childOk: true, tags: ['Ongoing', '10 categories', 'Portfolio'], blurb: 'Courses, museums, clubs, experiments and competitions, with skills tags and an annual portfolio.', loader: () => import('./learning/enrichment.js') },
      { id: 'mentors', name: 'Mentor & Coach Log', icon: 'users', color: '#F52390', tags: ['Ongoing', 'Profiles', 'Session notes'], blurb: 'A card for every mentor who shaped your child, with session notes, quality ratings and a legacy sentence.', loader: () => import('./learning/mentors.js') },
      { id: 'performance', name: 'Competition & Performance Record', icon: 'trophy', color: '#F5781E', tags: ['Per event', 'Emotional journal', 'Patterns'], blurb: 'Results plus the full story: preparation, mindset, reflection, personal bests and preparation-versus-result patterns.', loader: () => import('./learning/performance.js') },
      { id: 'book', name: 'Book Summary Journal', icon: 'edit', color: '#F74C5E', childOk: true, tags: ['Per book', '8 prompts', 'Ages 7–18'], blurb: 'Eight prompts after every book, from what it was about to the question it leaves you with.', loader: () => import('./learning/j-book.js') },
      { id: 'week', name: 'What I Learned This Week', icon: 'calendar', color: '#F5781E', childOk: true, tags: ['Weekly', '5 prompts', 'Metacognition'], blurb: 'Every Sunday, five prompts, five minutes: what I learned, what I still wonder, what I want next.', loader: () => import('./learning/j-week.js') },
      { id: 'vocab', name: 'Vocabulary Builder', icon: 'book', color: '#F52390', childOk: true, tags: ['Ongoing', 'Mastery levels', 'Review'], blurb: 'A personal dictionary: words in the child\'s own definitions, mastery levels and spaced review cards.', loader: () => import('./learning/j-vocab.js') },
      { id: 'debate', name: 'Debate Topics Journal', icon: 'message', color: '#101013', tags: ['Weekly topic', 'Both sides', 'Ages 8–18'], blurb: 'Twenty topics: write the strongest case on both sides before stating, and defending, your own view.', loader: () => import('./learning/j-debate.js') },
      { id: 'docs', name: 'Documentary & Film Log', icon: 'eye', color: '#F5781E', childOk: true, tags: ['Ongoing', 'Curiosity', 'Follow-ups'], blurb: 'What was watched, what it taught, the questions it sparked and the actions that followed.', loader: () => import('./learning/j-docs.js') },
      { id: 'podcast', name: 'Podcast & Audiobook Tracker', icon: 'music', color: '#F74C5E', childOk: true, tags: ['Ongoing', 'Insights', 'Follow-ups'], blurb: 'Every episode and audiobook, one insight each, and the curiosity follow-ups they open.', loader: () => import('./learning/j-podcast.js') },
      { id: 'dive', name: 'Topic Deep-Dive Planner', icon: 'rocket', color: '#F52390', tags: ['Per topic', '6 weeks', 'Output'], blurb: 'Turn a childhood obsession into six weeks of reading, media, hands-on work and a final output.', loader: () => import('./learning/j-dive.js') },
      { id: 'gk', name: 'General Knowledge Quiz Planner', icon: 'bulb', color: '#F5781E', childOk: true, tags: ['Monthly', 'Question bank', 'Scores'], blurb: 'A monthly plan, a growing question bank, scored quizzes and a log of the gaps that need work.', loader: () => import('./learning/j-gk.js') },
      { id: 'readlevel', name: 'Reading Level Progression Log', icon: 'rocket', color: '#F5781E', childOk: true, tags: ['10 stages', 'Fluency', 'Milestones'], blurb: 'Where the child is on the ladder from pre-reading to complex literature, with levels, words per minute and reading milestones.', loader: () => import('./learning/j-readlevel.js') },
      { id: 'style', name: 'Learning Style Assessment', icon: 'compass', color: '#F74C5E', childOk: true, tags: ['VARK', '10 questions', 'Every 1–2 years'], blurb: 'A ten-question VARK profile, the environment that suits the child and study methods for each learning style.', loader: () => import('./learning/j-style.js') },
      { id: 'awards', name: 'Academic Awards Journal', icon: 'medal', color: '#F52390', childOk: true, tags: ['Per award', 'Yearbook', 'Vault'], blurb: 'Every award with the work behind it and a parent note written to be read at twenty-five.', loader: () => import('./learning/j-awards.js') },
      { id: 'showcase', name: 'Talent Showcase Planner', icon: 'flag', color: '#101013', tags: ['Per performance', '12 weeks', '7 sheets'], blurb: 'A 12-week countdown, prep log, material heat map, mental preparation, equipment list and debrief.', loader: () => import('./learning/showcase.js') },
    ],
  },
  {
    id: 'cognitive', n: 4, name: 'Cognitive Growth Lab', live: true, blurb: 'Building the thinking mind: curiosity, creativity, memory, problem-solving and scientific reasoning.',
    hub: () => import('./cognitive/hub.js'),
    features: [
      { id: 'brain', name: 'Monthly Brain Challenge Calendar', icon: 'brain', color: '#F52390', childOk: true, tags: ['Daily','10 skills','Ages 2–12'], blurb: 'One cognitive challenge a day across ten skills, in three age bands, with a skill balance chart and monthly review.', loader: () => import('./cognitive/brain.js') },
      { id: 'curiosity', name: 'Curiosity Journal', icon: 'bulb', color: '#F5781E', childOk: true, tags: ['Ongoing','10 domains','Ages 5–18'], blurb: 'Start from a real question: theory, discovery, and the new questions each entry opens.', loader: () => import('./cognitive/j-curiosity.js') },
      { id: 'science', name: 'Science Experiment Planner', icon: 'flask', color: '#F74C5E', childOk: true, tags: ['Per experiment','9 sections','Ages 4–16'], blurb: 'Question, hypothesis, method, results and the surprise field, across ten scientific domains.', loader: () => import('./cognitive/j-science.js') },
      { id: 'problem', name: 'Problem-Solving Challenge Log', icon: 'puzzle', color: '#F52390', childOk: true, tags: ['Ongoing','8 frameworks','Ages 6–18'], blurb: 'Every problem worked through: first instinct, framework, outcome and what to do differently.', loader: () => import('./cognitive/j-problem.js') },
      { id: 'creative', name: 'Creativity Project Log', icon: 'palette', color: '#F5781E', childOk: true, tags: ['Per project','8 prompts','Ages 3–18'], blurb: 'Ten creative categories, the origin of each idea, and the next idea every project opens.', loader: () => import('./cognitive/j-creative.js') },
      { id: 'maths', name: 'Maths Concept Progression Map', icon: 'grid', color: '#F74C5E', tags: ['96 concepts','6 domains','Mastery map'], blurb: 'Conceptual understanding across number, pattern, space, proportion, logic and algebra.', loader: () => import('./cognitive/maths.js') },
      { id: 'memory', name: 'Memory & Retention Planner', icon: 'clock', color: '#F52390', childOk: true, tags: ['2–3 per week','10 techniques','Retention checks'], blurb: 'Plan sessions with the right technique, then run 1-day, 1-week and 1-month recall checks.', loader: () => import('./cognitive/j-memory.js') },
      { id: 'ctread', name: 'Reading & Critical Thinking Tracker', icon: 'bulb', color: '#F52390', childOk: true, tags: ['Per book', 'Ages 8–18', 'Critical thinking'], blurb: 'Take a stance on every book: evidence quality, what was missing, a question for the author, and a critical thinking score over time.', loader: () => import('./learning/j-ctread.js') },
    ],
  },
  ...[
    'Routine & Discipline Hub', 'Health Vault',
    'Nutrition & Growth Center', 'Social Life & Friendship', 'Character & Values OS', 'Financial Literacy & Future Planning OS', 'Memory & Legacy Vault', 'Parent-Child Review System',
  ].map((name, i) => ({ id: 'm' + (i + 5), n: i + 5, name, live: false, features: [] })),
];
export const findFeature = (mid, fid) => { const m = MODULES.find(x => x.id === mid); return m && { module: m, feature: m.features.find(f => f.id === fid) }; };
