// Platform module registry. Add the next module here and it appears in the sidebar and router.
export const MODULES = [
  {
    id: 'goal-planning', n: 1, name: 'Goal Planner OS', live: true, blurb: 'The planning backbone of ORCHARD, where every other module gets its direction.',
    features: [
      { id: 'monthly', name: 'Monthly Goal Sheet', icon: 'calendar', color: '#F5781E', tags: ['Monthly', 'Core', '10 life areas'], blurb: 'Set 1 to 3 goals per life area, check in at mid-month, close with an honest verdict.', loader: () => import('./goal-planning/monthly.js') },
      { id: 'annual', name: 'Annual Goal Planner', icon: 'target', color: '#F52390', tags: ['Annual', 'Vision', 'Whole child'], blurb: 'Vision, a goal per life area, quarterly checkpoints, child\'s wishes and the year-end reflection.', loader: () => import('./goal-planning/annual.js') },
      { id: 'sprint', name: '90-Day Sprint Planner', icon: 'rocket', color: '#7C4DFF', tags: ['Quarterly', '13 weeks', 'Concentrated'], blurb: 'Go deep on 1 to 3 areas for a quarter, in four phases with three built-in check-ins.', loader: () => import('./goal-planning/sprint.js') },
      { id: 'habits', name: 'Habit Tracker', icon: 'checkCircle', color: '#12945A', tags: ['Daily', 'Child-owned', 'Identity'], blurb: 'The daily practice system the child owns: tap to tick, watch the colour fill.', loader: () => import('./goal-planning/habits.js'), childOk: true },
      { id: 'milestone', name: 'Milestone Countdown', icon: 'flag', color: '#2F6FED', tags: ['Event-based', 'Backwards plan', 'Transitions'], blurb: 'Plan backwards from a date: 26 weeks, readiness scores, the day itself and the celebration.', loader: () => import('./goal-planning/milestone.js') },
    ],
  },
  ...[
    'Academic Command Center', 'Knowledge & Learning OS', 'Cognitive Growth Lab', 'Routine & Discipline Hub', 'Health Vault',
    'Nutrition & Growth Center', 'Social Life & Friendship', 'Character & Values OS', 'Financial Literacy & Future Planning OS', 'Memory & Legacy Vault', 'Parent-Child Review System',
  ].map((name, i) => ({ id: 'm' + (i + 2), n: i + 2, name, live: false, features: [] })),
];
export const findFeature = (mid, fid) => { const m = MODULES.find(x => x.id === mid); return m && { module: m, feature: m.features.find(f => f.id === fid) }; };
