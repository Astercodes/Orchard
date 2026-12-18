export const VISION_QS = [
  { id: 'become', q: 'Who do you want this child to become by the end of this year?', help: 'Not what you want them to achieve: who you want them to be. Write about character, growth, identity and the qualities you most want to see flourish.', chips: ['A child who is …', 'I want them to feel …', 'They are known for …'] },
  { id: 'important', q: 'What is the single most important thing for this child this year?', help: 'One sentence. The thing that matters more than any goal, grade or achievement.', chips: ['That they know …', 'That they learn to …'] },
  { id: 'need', q: 'What does this child need most from you as a parent this year?', help: 'Be honest. Not what is easiest to give: what they actually need from your time, presence and attention.', chips: ['More of my time for …', 'My patience when …', 'My full attention during …'] },
  { id: 'hope', q: 'What is your biggest hope for this child this year?', help: 'Write it freely. This is for you, not a report card. The biggest hope often points at the area where your attention will change the most.', chips: ['I hope that one day soon …'] },
  { id: 'concern', q: 'What is your biggest concern for this child this year?', help: 'Naming it honestly is the first step to planning around it. A concern named in January can be planned for. One that surfaces in October has already cost months.', chips: ['I worry that …', 'The pattern I keep noticing is …'] },
  { id: 'goodYear', q: 'How will you know at year-end that this was a good year for this child?', help: 'Define what success looks and feels like before the year begins.', chips: ['They will be able to …', 'We will have …'] },
];
export const PROFILE_QS = [
  ['stage', 'The biggest developmental stage or transition this year'],
  ['strength', 'One strength to build on intentionally'],
  ['challenge', 'One challenge to address with care and consistency'],
  ['describe', 'The word that best describes this child right now'],
];
export const QUARTERS = [
  { q: 1, name: 'Build the foundation', months: 'Jan to Mar', text: 'Establish the habit, routine or structure that makes the goal achievable. By the end of Q1 the goal should feel real, not aspirational.' },
  { q: 2, name: 'Develop momentum', months: 'Apr to Jun', text: 'Early results should become visible. Identify what is working and what needs adjusting now.' },
  { q: 3, name: 'Sustain and deepen', months: 'Jul to Sep', text: 'Goals stall after summer. Deliberately re-establish the Q1 and Q2 conditions.' },
  { q: 4, name: 'Complete and reflect', months: 'Oct to Dec', text: 'Complete, consolidate and reflect. Achieved, partially achieved or honestly assessed: all of it is useful data.' },
];
export const QUARTER_REVIEW = {
  1: ['Is the Q1 checkpoint achieved? If not, what specifically got in the way?', 'Is the Q2 checkpoint still realistic given what you now know about this child?', 'What one action this month would most move each goal forward?'],
  2: ['Is the annual goal still the right goal for this child right now?', 'What have Q1 and Q2 told you about this child\'s trajectory?', 'Is there a goal that should be replaced with a more relevant one?'],
  3: ['Which goals survived the summer and which need re-establishing from scratch?', 'Is the Q4 checkpoint achievable by December with focused effort?', 'What does this child most need from you in the final quarter?'],
  4: ['For each goal: achieved, partially achieved or not achieved?', 'What one thing would you do differently in next year\'s goal-setting?', 'Open the year-end reflection now and begin writing while it is fresh.'],
};
export const YEAR_END = [
  ['sentence', 'The year in one sentence', 'The sentence that captures who this child was this year. Keep writing until you find the one that is true, not the one that sounds good.'],
  ['proud', 'The goal we are most proud of', 'Which goal produced the most growth or joy? What did it take? What changed in the child?'],
  ['missed', 'The goal we did not reach, and what we learned', 'Name it honestly. What stood in the way, and what did you learn?'],
  ['surprise', 'How this child surprised us', 'The moment, the quality, the thing you did not see coming.'],
  ['grew', 'The life area that grew the most', 'Where was the greatest positive change? What drove it?'],
  ['focus', 'The life area that needs the most focus next year', 'Be specific. What is the gap and why has it persisted?'],
  ['parent', 'What kind of parent were you this year?', 'Honest self-assessment. Not what you intended: what you actually did.'],
  ['nextVision', 'The vision for next year', 'One paragraph. Who do you want this child to become by the same time next year?'],
  ['remember', 'One thing you want this child to remember about this year', 'If they could take one thing forward into adulthood from this year, what would it be?'],
  ['letter', 'A letter to this child, about this year', 'Write freely. This goes in the Memory & Legacy Vault.'],
];
export const MONTH_REFLECT = [['win', 'Biggest win this month'], ['challenge', 'Biggest challenge this month'], ['carry', 'What to carry into next month'], ['different', 'One thing to do differently']];

export const SPRINT_PHASES = [
  { n: 1, name: 'Foundation', weeks: [1, 4], cls: 'ph-1', color: '#2F6FED', tag: 'Setting the conditions', text: 'Create the structure, routine and environment that will let results emerge. Foundation weeks look slow. They are not.' },
  { n: 2, name: 'Development', weeks: [5, 8], cls: 'ph-2', color: '#12945A', tag: 'Building the capability', text: 'Progressive, consistent, week-by-week building of the skill, behaviour or habit. Do not pivot if it feels slow.' },
  { n: 3, name: 'Intensify', weeks: [9, 12], cls: 'ph-3', color: '#D08A0E', tag: 'Consolidation', text: 'Intensity is highest. Embed what has been built and prepare for the close. Do not start entirely new approaches.' },
  { n: 4, name: 'Sprint Close', weeks: [13, 13], cls: 'ph-4', color: '#CF3B3B', tag: 'Final assessment', text: 'Final assessment, honest status, quarter review. Honest accounting only.' },
];
export const phaseOfWeek = w => SPRINT_PHASES.find(p => w >= p.weeks[0] && w <= p.weeks[1]);
export const SPRINT_CHECKINS = {
  4: { title: 'Week 4 check-in', sub: 'End of Foundation · 20 min · do it with the other parent if co-parenting', next: 'Unlocks Development (weeks 5 to 8)', qs: [['working', 'What is working well enough to protect and build on in weeks 5 to 8?'], ['obstacle', 'Has the parent commitment been kept for 4 weeks? Any obstacle you did not anticipate?'], ['change', 'What needs to change before the Development phase begins? Are the weekly actions specific enough?']] },
  8: { title: 'Week 8 check-in', sub: 'End of Development · 25 min · the most important of the three', next: 'Unlocks Intensify (weeks 9 to 12)', qs: [['changed', 'What has genuinely changed in this child over 8 weeks? Name it specifically.'], ['adjust', 'For any sprint off track: reduce the scope or increase the support. Which, and how?'], ['week13', 'What does a successful Week 13 look like? Define it now, before the final push.']] },
  13: { title: 'Week 13 sprint close', sub: 'Final status · 30 to 40 min · done together as a family ritual', next: 'Closes the quarter', qs: [['significant', 'What is the single most significant change in this child over 90 days?'], ['least', 'Which sprint produced the least progress, and why, honestly?'], ['proved', 'What did this child prove about themselves through the process?']] },
};
export const QUARTER_REVIEW_SPRINT = [
  ['sentence', 'The quarter in one sentence', 'The single sentence that captures what happened for this child this quarter.'],
  ['most', 'The sprint that produced the most growth', 'Name it specifically. What changed in the child? What drove it?'],
  ['least', 'The sprint that produced the least', 'Name it honestly. Was the goal wrong, the support insufficient, the timing poor?'],
  ['surprise', 'The most surprising thing that happened', 'What did you not predict at the start of the 90 days?'],
  ['proved', 'What the child proved about themselves', 'Not the results: the character. What did you observe?'],
  ['parent', 'What you as a parent would do differently', 'Honest self-assessment. Not what you intended: what you actually did.'],
  ['next', 'The focus areas for next quarter', 'Based on this quarter\'s data, not habit or wishful thinking.'],
  ['vision', 'The vision for next quarter', 'Who do you want this child to become by the end of the next 90 days?'],
  ['letter', 'A letter to your child about this quarter', 'Write freely. This goes in the Memory & Legacy Vault.'],
];

// ----- Milestone
export const MS_TYPES = ['Exam', 'Performance', 'Sporting Event', 'School Transition', 'Key Birthday', 'Custom'];
export const MS_READINESS = ['Just beginning', 'Some preparation done', 'Good foundation', 'Nearly ready'];
export const MS_FOCUS = ['Preparation', 'Academic and Skill Work', 'Practice and Rehearsal', 'Mindset and Confidence', 'Physical Readiness', 'Nutrition and Sleep', 'Logistics and Admin', 'Review and Assess'];
export const MS_PHASES = [
  { id: 'e', name: 'Early Preparation', weeks: [1, 6], cls: 'ph-e', color: '#2F6FED', tag: 'Foundation setting', text: 'Create the routine, resources, schedule and a baseline assessment. Do not rush into intensity.' },
  { id: 'm', name: 'Building Momentum', weeks: [7, 16], cls: 'ph-m', color: '#7C4DFF', tag: 'Core development', text: 'Regular practice, progressive challenge, progress checks. One missed week is recoverable. Two in a row needs a reassessment.' },
  { id: 'f', name: 'Final Push', weeks: [17, 24], cls: 'ph-f', color: '#D08A0E', tag: 'Consolidation', text: 'Mock conditions, dress rehearsals, gap-filling and confidence. Do not introduce entirely new material.' },
  { id: 'w', name: 'Milestone Week', weeks: [25, 26], cls: 'ph-w', color: '#CF3B3B', tag: 'Rest, restore, perform', text: 'Reduce intensity. Light review only, logistics finalised, early nights. Protect sleep and calm.' },
];
export const msPhase = w => MS_PHASES.find(p => w >= p.weeks[0] && w <= p.weeks[1]);
// Default weekly focus pattern per phase (cycled), tuned by milestone type.
const base = { e: ['Preparation', 'Academic and Skill Work', 'Logistics and Admin', 'Mindset and Confidence'], m: ['Academic and Skill Work', 'Practice and Rehearsal', 'Physical Readiness', 'Academic and Skill Work', 'Mindset and Confidence'], f: ['Practice and Rehearsal', 'Review and Assess', 'Mindset and Confidence', 'Logistics and Admin'], w: ['Nutrition and Sleep', 'Mindset and Confidence'] };
export function defaultFocus(type, week) {
  const ph = msPhase(week).id; let arr = base[ph].slice();
  if (type === 'Sporting Event' && ph !== 'w') arr = arr.map(a => a === 'Academic and Skill Work' ? 'Physical Readiness' : a);
  if (type === 'Performance' && ph !== 'w') arr = arr.map(a => a === 'Academic and Skill Work' ? 'Practice and Rehearsal' : a);
  if (type === 'School Transition') arr = arr.map(a => a === 'Academic and Skill Work' ? 'Mindset and Confidence' : a);
  return arr[(week - msPhase(week).weeks[0]) % arr.length];
}
export const FOCUS_TASKS = {
  'Preparation': ['Agree the preparation schedule and put it where the child can see it', 'Gather every resource and piece of equipment needed', 'Do a baseline check of where the child is today'],
  'Academic and Skill Work': ['Two focused skill sessions of 25 minutes', 'One short check of what was learned this week', 'Identify the single weakest topic and plan to close it'],
  'Practice and Rehearsal': ['Complete two practice runs under realistic conditions', 'Review one run together and name one thing that went well', 'Agree one specific improvement for next week'],
  'Mindset and Confidence': ['Ask the child how they feel about it and listen without fixing', 'Write down three things they can already do well', 'Practise one calming routine (breathing, walk, music)'],
  'Physical Readiness': ['Keep a consistent bedtime for all seven nights', 'One active session the child enjoys', 'Check energy and appetite and note any pattern'],
  'Nutrition and Sleep': ['Plan simple, familiar meals for the week', 'Screens off one hour before bed', 'Protect an early night on at least five evenings'],
  'Logistics and Admin': ['Confirm date, time, location and travel plan', 'Check forms, fees, paperwork and equipment', 'Prepare a backup plan for transport and timing'],
  'Review and Assess': ['Take one full mock or dress rehearsal', 'Mark it together and list the three biggest gaps', 'Close the most important gap before the weekend'],
};
export const READINESS_DIMS = [['prep', 'Preparation', 'Has the structured preparation work been done this week?'], ['mind', 'Mindset', 'Confidence, attitude and emotional relationship with the milestone.'], ['phys', 'Physical', 'Sleep, energy, nutrition and fitness where relevant.'], ['skills', 'Skills and Knowledge', 'How close is actual capability to what the milestone requires? The most honest score.']];
export const DAY_LISTS = [
  { id: 'night', title: 'The night before', ico: 'moon', items: ['Lay out all items needed: clothes, equipment, paperwork', 'Confirm the time and location of the milestone', 'Set alarm(s) with generous extra time built in', 'Prepare a good meal, avoiding anything new or unusual', 'Agree the morning routine in advance with your child', 'Write a short note of encouragement to leave for your child', 'Early bedtime: protect sleep above everything else'] },
  { id: 'morning', title: 'The morning of', ico: 'clock', items: ['Wake up with plenty of time: no rushing today', 'Good breakfast, eaten calmly and not on the move', 'Check all items are packed and nothing is forgotten', 'Leave early and build in buffer time for travel', 'Offer a word of encouragement: effort, not outcome', 'Ask how they are feeling and listen without fixing', 'Remind them of what they have done to prepare'] },
  { id: 'event', title: 'At the event', ico: 'flag', items: ['Arrive early and orientate: venue, facilities, key people', 'Support without managing: stay calm, let them lead', 'Take a photograph to mark the moment', 'Observe and note what you want to remember about this day'] },
  { id: 'after', title: 'Immediately after', ico: 'gift', items: ['Celebrate the effort before the result', 'Ask one open question ("How did that feel?") and listen fully', 'Avoid replaying mistakes immediately: let it settle', 'Go to the celebration you planned in advance', 'Take a photo that captures the mood of the moment', 'Log the day in the Memory Vault'] },
];
export const CELEBRATION = [['how', 'How we will celebrate', 'The activity, meal, experience or gesture planned to mark this milestone.'], ['who', 'Who will be there', 'Family, friends, mentors, coaches who will be part of this moment.'], ['say', 'What we want to say to our child', 'The words you want your child to hear from you, whatever the result.'], ['remember', 'How we will remember it', 'Photo plan, Memory Vault entry, letter to child, keepsake.'], ['meaning', 'What this milestone means, whatever the outcome', 'What the effort itself already proves about this child.']];
export const MS_REFLECTION = [['day', 'What happened: the day in one paragraph', 'What happened, how it unfolded, what the atmosphere was like.'], ['result', 'The result or outcome', 'Was it what you hoped for? Better or different than expected?'], ['handled', 'How the child handled it', 'During, immediately after, and in the hours that followed.'], ['proud', 'What you are most proud of', 'Not the result: the effort, the character, the moment of courage or persistence.'], ['different', 'What you would do differently in preparation', 'What worked? What would you change?'], ['proved', 'What this child proved about themselves today', 'The quality this milestone brought out that you want them to always know you saw.'], ['memory', 'The memory you will never forget from this day', 'One specific moment, sentence, expression or image to preserve.'], ['letter', 'A letter to your child about this milestone', 'Write freely. For the Memory Vault.']];
