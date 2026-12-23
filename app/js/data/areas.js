// Canonical 10 life areas (from the ORCHARDS Platform Reference, Section 03).
// NOTE: the source workbooks vary slightly (Health/Habits/Talent). Edit this one list to change them everywhere.
export const AREAS = [
  { id: 'academics', name: 'Academics', color: '#F5781E', icon: 'book', blurb: 'School performance, grades, study habits, homework discipline, reading level and subject mastery.' },
  { id: 'cognitive', name: 'Cognitive', color: '#F56F2B', icon: 'bulb', blurb: 'Thinking skills, curiosity, memory, problem-solving and self-directed learning.' },
  { id: 'emotional', name: 'Emotional', color: '#F56537', icon: 'heart', blurb: 'Self-regulation, emotional literacy, resilience under pressure and empathy.' },
  { id: 'social', name: 'Social', color: '#F55C44', icon: 'users', blurb: 'Friendship quality, communication, conflict resolution, belonging and social confidence.' },
  { id: 'physical', name: 'Physical', color: '#F55251', icon: 'activity', blurb: 'Fitness, sport, active movement, motor development and physical habits.' },
  { id: 'character', name: 'Character', color: '#F5495D', icon: 'shield', blurb: 'Integrity, honesty, kindness, gratitude, service and moral courage.' },
  { id: 'nutrition', name: 'Nutrition', color: '#F53F6A', icon: 'leaf', blurb: 'Diet quality, food variety, hydration, relationship with food and mealtime habits.' },
  { id: 'creativity', name: 'Creativity', color: '#F53677', icon: 'pen', blurb: 'Art, music, writing, making, designing and performing: creative expression and identity.' },
  { id: 'knowledge', name: 'Knowledge', color: '#F52C83', icon: 'bookOpen', blurb: 'Books read, topics explored and general knowledge: intellectual life for its own sake.' },
  { id: 'wellbeing', name: 'Wellbeing', color: '#F52390', icon: 'moon', blurb: 'Sleep quality, stress, energy, mood stability and the child\'s sense of happiness and safety.' },
];
export const AREA = Object.fromEntries(AREAS.map(a => [a.id, a]));

export const GOAL_BANK = {
  academics: ['Achieve a B+ average in Maths this month', 'Read one full chapter book independently', 'Complete all homework on the day it is set', 'Learn and use 20 new vocabulary words', 'Revise for the upcoming test across 5 separate sessions', 'Understand and explain one new concept per subject', 'Read for 20 minutes every school evening', 'Write one piece of extended writing this month'],
  cognitive: ['Complete one logic puzzle or brain challenge per week', 'Research and present one topic of personal interest', 'Learn a new skill requiring sustained mental effort', 'Practise creative problem-solving in an everyday situation', 'Build a memory technique and use it consistently'],
  emotional: ['Name and journal feelings 4 days per week', 'Complete a daily 5-minute mindfulness practice', 'Identify one emotional trigger and agree a response plan', 'Manage one stressful situation without shutting down', 'Express one difficult feeling to a trusted person', 'Write 3 things I am grateful for daily for 2 weeks'],
  social: ['Strengthen one existing friendship this month', 'Reach out to someone new, or someone drifted from', 'Practise active listening in family conversations', 'Lead or contribute to a group project at school', 'Write a genuine message of appreciation to someone', 'Initiate a conversation with one new person at school each week'],
  physical: ['Complete 30 minutes of active exercise 5 days per week', 'Reach a personal best in a chosen physical challenge', 'Attend every scheduled sports training or class', 'Walk or cycle to school at least 3 days per week', 'Complete a morning stretch routine every single day', 'Try one new physical activity this month'],
  character: ['Do something kind for someone without being asked', 'Be honest in one difficult situation rather than avoiding it', 'Apologise genuinely and immediately when in the wrong', 'Resist complaining for one full week', 'Help at home consistently without being reminded', 'Stand up for someone who needed support this month'],
  nutrition: ['Drink 6+ glasses of water every day this month', 'Eat a vegetable or fruit with every meal for 3 weeks', 'Try 3 foods never eaten before by month end', 'Eat breakfast every school day', 'Cook or prepare one full meal independently', 'No ultra-processed food for 2 weeks in a row'],
  creativity: ['Complete one creative project from start to finish', 'Practise a chosen creative skill for 20 minutes daily', 'Write, draw or make something to share with someone', 'Learn one new creative technique this month', 'Attend one cultural event or performance', 'Create something inspired by a topic being studied'],
  knowledge: ['Read one non-fiction book on a topic of curiosity', 'Watch one documentary and explain 3 things learned', 'Visit a library or museum, in person or virtually', 'Listen to one audiobook or podcast series', 'Teach a family member one thing learned this month'],
  wellbeing: ['In bed by the agreed time on 6 nights out of 7', 'No screens for 1 hour before bed every day', 'Spend 30 minutes outside every day', 'Keep screen time within agreed limits all month', 'Complete a morning routine without reminders', 'Check in on how I am feeling each evening'],
};

// Words that make a goal hard to verify.
export const VAGUE = ['better', 'more', 'less', 'try', 'improve', 'good', 'nice', 'enough', 'some', 'help', 'be kinder', 'confident', 'healthier', 'well'];
export function goalQuality(text) {
  const t = (text || '').trim();
  if (!t) return null;
  const hasNum = /\d|\b(one|two|three|four|five|six|every|each|daily|weekly|per)\b/i.test(t);
  const vague = VAGUE.filter(w => new RegExp('\\b' + w + '\\b', 'i').test(t));
  const ands = (t.match(/\band\b/gi) || []).length;
  const short = t.split(/\s+/).length < 4;
  if (short) return { ok: false, msg: 'Too short to check at month end. Add a number or frequency.' };
  if (ands > 1) return { ok: false, msg: 'Looks like more than one goal. One goal per slot.' };
  if (!hasNum) return { ok: false, msg: 'Add a number or frequency so a stranger could tell if it was achieved.' };
  if (vague.length && !/\d/.test(t)) return { ok: false, msg: `"${vague[0]}" is hard to measure. Say what you will see.` };
  return { ok: true, msg: 'Specific and checkable in under 60 seconds.' };
}
