// Spiritual Development reference data. Faith-neutral: prompts and lists work for any tradition, a mixed family, or a secular household.
export const TRADITIONS = ['Christian', 'Muslim', 'Hindu', 'Sikh', 'Jewish', 'Buddhist', "Baha'i", 'African traditional', 'Humanist or secular', 'Mixed family', 'Exploring', 'Other'];
export const Q_CATS = ['God or the divine', 'Death and what comes after', 'Right and wrong', 'Why bad things happen', 'Purpose and meaning', 'Prayer and meditation', 'Other faiths and beliefs', 'Science and faith', 'Belonging and identity', 'Nature and creation', 'Other'];
export const Q_STATUS = ['Open', 'Exploring', 'Settled for now'];
export const Q_FROM = ['The child asked', 'A parent wondered', 'Came up at school', 'Came up at a gathering', 'From a story or film'];
export const BAND_NAMES = ['Under 7', '7 to 11', '12 to 15', '16 and over'];
export const bandOf = a => a < 7 ? 0 : a < 12 ? 1 : a < 16 ? 2 : 3;
export const PROMPTS = [
  ['Where do you feel peaceful?', 'What are you thankful for today?', 'Who do you want to say sorry to, or thank?', 'What is the kindest thing someone did for you this week?', 'What do you think happens when we are very quiet and still?', 'What makes you feel small in a good way, like stars or the sea?'],
  ['Why do you think people pray, meditate or sit quietly?', 'What do you think is the right thing to do when it is hard?', 'Where did the world come from, in your own words?', 'What happens to us when we die? What do you hope?', 'What is something our family does that you would like to keep when you grow up?', 'Who do you go to when you are sad, and why?'],
  ['What do you believe, and what are you not sure about yet?', 'Is there something you were taught that you want to understand better?', 'How do you decide what is right when friends disagree?', 'What do you think about people who believe something different from us?', 'When did you last feel truly connected to something bigger than yourself?', 'What would you want to ask an elder or leader you trust?'],
  ['What gives your life meaning right now?', 'Which of our family practices will you keep, change or leave, and why?', 'How do your beliefs show up in how you treat people?', 'What questions are you holding that do not have easy answers?', 'What kind of person do you want to be known as?', 'Where do you find rest, and where do you find purpose?'],
];
export const PRACTICES = ['Prayer', 'Meditation', 'Quiet time', 'Reading or reciting', 'Gratitude', 'Breathing and stillness', 'Song, chant or hymn', 'Fasting or abstaining', 'Walking in nature', 'Other'];
export const PRACTICE_WITH = ['Alone', 'With a parent', 'With the family', 'With the community'];
export const GATHER_KINDS = ['Worship or service', 'Study class or Sunday school', 'Youth group', 'Festival gathering', 'Charity or volunteering event', 'Retreat or pilgrimage', 'Naming, wedding or funeral', 'Home gathering', 'Other'];
export const TEXT_KINDS = ['Sacred text', 'Teaching or sermon', 'Story or parable', 'Prayer or blessing', 'Poem or song', 'Wisdom saying', 'Other'];
export const MEM_STATUS = ['Learning', 'Can say it with help', 'Memorised', 'Understood and memorised'];
export const RITE_STATUS = ['Thinking about it', 'Preparing', 'Done', 'Not for us'];
// Typical rites and milestones. Practices and ages vary by community: ask your own leader before you plan.
export const RITES = [
  ['Christian', 'Baptism or christening', 'Infancy, or when the person chooses'], ['Christian', 'First Communion', 'About 7 to 9'], ['Christian', 'Confirmation', 'About 11 to 16'],
  ['Muslim', 'Naming and aqiqah', 'First week after birth'], ['Muslim', 'First Quran lessons and Bismillah', 'About 4 to 7'], ['Muslim', 'First full fast', 'Around puberty, built up gently'], ['Muslim', 'Completing the Quran (khatm)', 'Varies'],
  ['Hindu', 'Naming (namakarana)', 'First weeks'], ['Hindu', 'First rice (annaprashana)', 'About 6 months'], ['Hindu', 'Sacred thread (upanayana)', 'About 8 to 12, in some families'],
  ['Sikh', 'Naming (naam karan)', 'First weeks'], ['Sikh', 'Turban tying (dastaar bandi)', 'Teens, in many families'], ['Sikh', 'Initiation (amrit sanchar)', 'When the person is ready and chooses'],
  ['Jewish', 'Naming or brit', 'First week or weeks'], ['Jewish', 'Bar or bat mitzvah', 'About 12 to 13'],
  ['Buddhist', 'Taking refuge or a blessing', 'When the family chooses'], ['Buddhist', 'Short temple stay or novice time', 'Teens, in some communities'],
  ["Baha'i", 'Junior youth programme', 'About 11 to 14'], ["Baha'i", 'Declaring belief', 'From about 15'],
  ['Humanist or secular', 'Naming ceremony', 'Infancy'], ['Humanist or secular', 'Coming-of-age ceremony', 'About 13 to 18'],
];
export const FESTIVALS = [
  ['Christian', 'Advent and Christmas', 'Winter'], ['Christian', 'Lent and Easter', 'Spring'], ['Muslim', 'Ramadan', 'Dates move each year'], ['Muslim', 'Eid al-Fitr', 'End of Ramadan'], ['Muslim', 'Eid al-Adha', 'Dates move each year'],
  ['Hindu', 'Diwali', 'Autumn'], ['Hindu', 'Holi', 'Spring'], ['Sikh', 'Vaisakhi', 'April'], ['Sikh', 'Gurpurab', 'Dates vary'], ['Jewish', 'Rosh Hashanah and Yom Kippur', 'Autumn'], ['Jewish', 'Hanukkah', 'Winter'], ['Jewish', 'Passover', 'Spring'],
  ['Buddhist', 'Vesak', 'May'], ["Baha'i", 'Naw-Ruz', 'March'], ['Humanist or secular', 'Solstices and harvest', 'Through the year'],
];
export const FEST_CUSTOMS = ['Special food', 'Fasting or abstaining', 'Giving to others', 'Worship or prayer', 'Lights or decorations', 'Family gathering', 'Stories', 'New clothes', 'Music or dance'];
export const MENTOR_ROLES = ['Faith leader', 'Teacher or class leader', 'Youth leader', 'Elder or grandparent', 'Chaplain or counsellor', 'Spiritual friend', 'Other'];
export const SAFEGUARD = [
  ['Two adults or an open space', 'Any adult working with your child on faith matters should be in a group or in sight of others, never alone behind a closed door.'],
  ['Ask about their checks', 'A good community has a safeguarding lead and checks adults who work with children. Ask who it is. A good one is glad you asked.'],
  ['Keep talking afterwards', 'Ask what was taught and how it felt. A child who can describe it freely is usually fine. Notice if they go quiet or dread a visit.'],
  ['Your child can say no', 'Belief cannot be forced. If something feels wrong or frightening, stop, listen and talk to the leader. You can always step back.'],
  ['Secrets are not part of it', 'No adult should ask your child to keep a secret from you. Tell your child that this is always the rule.'],
  ['Know where to report', 'If something worries you, speak to the community safeguarding lead, then your local child protection service. For danger now, call the emergency number.'],
];
export const GIVING_KINDS = ['Charity or alms', 'Tithe or regular giving', 'Food or clothes', 'Time and volunteering', 'Helping a neighbour', 'Fundraising', 'Other'];
export const WONDER_PLACES = ['Outdoors', 'At the water', 'Under the stars', 'At a place of worship', 'With music or art', 'At home', 'With people I love', 'Somewhere else'];
export const MINDFUL = ['Breathing', 'Body scan', 'Mindful walking', 'Mindful listening', 'Mindful eating', 'Stillness and quiet', 'Other'];
export const RITUAL_KINDS = ['Grace or blessing at meals', 'Bedtime prayer or reflection', 'Weekly day of rest', 'Fasting or abstaining together', 'Giving together', 'Storytelling', 'Festival custom', 'Family quiet time', 'Naming or birthday blessing', 'Other'];
export const RITUAL_STATUS = ['Keeping it up', 'Starting', 'Paused', 'Let go'];
export const HARD_KINDS = ['Death of a person', 'Death of a pet', 'Illness or hospital', 'Family change', 'Moving or leaving friends', 'Other loss'];
export const HELPED = ['Talking', 'Prayer or ritual', 'Being outdoors', 'A hug and quiet', 'Music or art', 'A leader or elder', 'Time', 'Other'];
export const FORGIVE_STEPS = ['Named what happened', 'Said how it felt', 'Said sorry', 'Listened to the other side', 'Let go of the anger', 'Made it right', 'Asked for help', 'Not ready yet'];
export const SPIRIT_RULES = [
  ['Belief belongs to the child', 'You can share a tradition and invite your child into it, but you cannot make them believe. The aim is a child who understands, questions and chooses with a clear head and a warm heart.'],
  ['Questions are welcome', 'A question is a sign of growth, not rebellion. "I do not know, let us find out together" is a good answer.'],
  ['Practice before explanation', 'Young children learn through doing: a shared meal blessing, a quiet moment, a story. Meaning grows later.'],
  ['Respect other paths', 'Teach your own tradition with love and teach respect for others in the same breath. Children notice how we speak about people who believe differently.'],
  ['Keep it private to your family', 'This record of belief and doubt belongs to your family. It is stored in your account and never shared outside it.'],
];
export const FAMILY_PROMPTS = ['What are three things we are thankful for this week?', 'When did you feel most peaceful lately?', 'Who showed us kindness this week, and how could we thank them?', 'What is a rule of our family that you think is a good one? Why?', 'What did you learn from someone who believes differently from us?', 'What is a hard thing we got through together?', 'Where did you see something beautiful today?', 'What is one thing we could give away this month?', 'What do we want to keep doing when you are grown up?', 'When did you last say sorry and mean it?', 'What is a story from our family that we should never forget?', 'What would you ask a wise person if you could ask anything?', 'What makes you feel safe?', 'What does a good friend do?', 'What is something you are not sure about, and would like to talk about?', 'How do we want people to feel when they leave our home?'];
export const DAYS7 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const COMFORT = ['Talk about them', 'Look at photographs', 'Light a candle', 'Draw or write them a letter', 'Plant something', 'Pray or sit quietly', 'Make their favourite food', 'Visit a place they loved'];
export const LADDER = ['Named what happened', 'Said how it felt', 'Said sorry', 'Listened to the other side', 'Let go of the anger', 'Made it right'];
