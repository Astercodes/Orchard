// VARK learning style assessment content.
export const VARK_Q = [
  ['When I want to remember something new, I usually…', 'Draw a picture, diagram or mind map', 'Say it aloud or make a rhyme', 'Write it down or read it again', 'Act it out or practise it'],
  ['When learning a new skill, I prefer to…', 'Watch someone demonstrate it', 'Listen to the instructions', 'Read the instructions', 'Jump in and try it'],
  ['When I am confused in school, I…', 'Ask the teacher to show or draw it', 'Ask someone to explain it', 'Re-read it or look it up', 'Try again a different way'],
  ['When revising, I like…', 'Colour-coded notes and diagrams', 'Reading aloud or discussing', 'Writing notes and summary lists', 'Practice questions or acting it out'],
  ['When describing an event, I…', 'Use visual language: what it looked like', 'Tell it as a story with voices', 'Give a detailed, sequenced explanation', 'Use gestures and demonstrate'],
  ['I get bored in a lesson when…', 'There is nothing to look at', 'We read silently with no discussion', 'It is too practical and not enough explanation', 'We sit still for too long'],
  ['I remember best when I…', 'Saw a chart or video', 'Heard it explained or in a song', 'Read or wrote it', 'Did something physical'],
  ['My ideal study setup is…', 'A tidy, colour-coded space', 'Somewhere to talk through ideas or listen', 'A desk with notes and writing tools', 'Room to move, stand or change location'],
  ['When teaching someone else, I…', 'Draw diagrams', 'Explain verbally', 'Write a structured explanation', 'Show them by doing it together'],
  ['In a creative project, I…', 'Focus on the look, layout and colour', 'Talk through ideas first', 'Plan in writing first', 'Start making immediately'],
];
export const VARK = {
  V: { name: 'Visual', tag: 'Learns by seeing', blurb: 'Remembers diagrams, colour, layout and pictures. Thinks in images and spots patterns on the page.', env: 'A tidy, well-lit space with wall space for charts, mind maps and timelines. Minimal clutter.', res: 'Mind maps, colour-coded notes, diagrams, flashcards with pictures, videos, infographics, highlighters.' },
  A: { name: 'Auditory', tag: 'Learns by hearing', blurb: 'Remembers what was said. Learns through discussion, explanation, rhythm and repetition aloud.', env: 'A space where talking is allowed. Study with a partner, or record and replay. Background sound may help or distract; test both.', res: 'Podcasts, audiobooks, reading aloud, discussion groups, songs and rhymes, recording notes, teaching someone else.' },
  R: { name: 'Reading/writing', tag: 'Learns by words', blurb: 'Remembers what was read and written. Thinks in lists, definitions and structured text.', env: 'A quiet desk with writing tools and room for notebooks. Calm and orderly.', res: 'Written notes, summaries, lists, glossaries, essays, textbooks, rewriting notes in their own words.' },
  K: { name: 'Kinaesthetic', tag: 'Learns by doing', blurb: 'Remembers what was practised. Needs movement, hands-on tasks, real examples and breaks.', env: 'Room to move, stand and change position. Short, active sessions with regular breaks.', res: 'Experiments, models, role play, practice questions, walking while revising, building, real-world tasks.' },
};
export const STYLE_STAGES = [['Nursery & Reception', '3–5'], ['KS1', '5–7'], ['KS2 lower', '7–9'], ['KS2 upper', '9–11'], ['KS3', '11–14'], ['KS4', '14–16'], ['KS5 / post-16', '16–18']];
export const STYLE_ENV = [
  { k: 'e1', name: 'Social', lo: 'Alone', hi: 'Group' }, { k: 'e2', name: 'Session length', lo: 'Short bursts (15–25 min)', hi: 'Long (60–90 min)' }, { k: 'e3', name: 'Sound', lo: 'Silence', hi: 'Music or noise' },
  { k: 'e4', name: 'Time of day', lo: 'Morning', hi: 'Evening' }, { k: 'e5', name: 'Structure', lo: 'Rigid', hi: 'Flexible' }, { k: 'e6', name: 'Approach', lo: 'Read first', hi: 'Do first' },
];
