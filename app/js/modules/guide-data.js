// Getting-started guide content: seven age stages from birth to 25. Each has a case study (an illustrative family), a how-to tutorial, pitfalls and conversation starters.
export const GUIDE = [
  { id: 'baby', from: 0, to: 2, ages: '0 to 2', name: 'Babies and toddlers', scene: 'baby', tag: 'Health first, memories always',
    intro: 'In the first two years the job is simple: keep your child healthy, keep a calm rhythm, and capture the moments that will blur by next month. ORCHARDS asks for a few minutes a week, no more.',
    matters: ['A clear health record: vaccines, allergies, the red book in one place', 'Sleep, feeding and growth, watched as trends rather than single numbers', 'Short written memories while they are still fresh'],
    case: { title: 'Case study: Zara, 7 months', family: 'Ada and Tunde, first-time parents, both back at work part-time', intro: 'They felt they were forgetting everything: which jab was next, when Zara last had a growth check, what the health visitor said. Here is how they used ORCHARDS over the first three months.',
      beats: [
        { when: 'Day 1', title: 'The health basics go in once', text: 'Ada typed Zara\'s birth details, blood group and the vaccine schedule into the Health Vault in one sitting of twenty minutes. Tunde was added as the second parent.', go: ['health/master', 'Master Medical History'] },
        { when: 'Week 2', title: 'Growth gets a baseline', text: 'After the health visitor weighed Zara they logged it. A single point means little, but it gave the chart a starting line.', go: ['nutrition/growth', 'Growth chart'] },
        { when: 'Month 1', title: 'A pattern shows up in sleep', text: 'Two weeks of nightly sleep entries showed the long stretch always came after the earlier bath. They moved bath time and the long stretch grew by an hour.', go: ['health/sleep', 'Sleep Tracker'] },
        { when: 'Month 2', title: 'The vaccine reminder lands', text: 'The reminder bell flagged the 8-week injections five days ahead, so the appointment was booked rather than remembered at the last minute.', go: ['health/vacc', 'Vaccination Record'] },
        { when: 'Month 3', title: 'The first letter', text: 'Tunde wrote a four-line milestone letter on the night Zara first laughed out loud. It took two minutes and is already the most-read page in the app.', go: ['memory/milestones', 'Milestone Letters'] }],
      outcome: 'At the 9-month review the health visitor asked about sleep and feeding. Ada opened the growth chart and sleep trend on her phone instead of guessing.', lesson: 'Do the health basics once, then add one small record a week. Consistency beats completeness.' },
    tutorial: [
      { title: 'Record the health basics once', text: 'Open Master Medical History and fill birth details, blood group and any conditions. Then tick doses in the Vaccination Record. You will only do this once, and every printout later draws on it.', demo: 'ticks', go: ['health/master', 'Start with the health record'] },
      { title: 'Log sleep for two weeks', text: 'Add bedtime, wake time and how settled the night felt. After about fourteen nights the Sleep Tracker draws a chart and starts to point out what helps.', demo: 'bars', go: ['health/sleep', 'Open the Sleep Tracker'] },
      { title: 'Track growth as a line, not a number', text: 'Add height and weight after each clinic visit. The chart compares against reference bands, so you see the curve. Do not worry about one reading.', demo: 'ring', go: ['nutrition/growth', 'Open the growth chart'] },
      { title: 'Write one memory a month', text: 'A few honest lines about a first. Date them and seal them. Future you, and your child, will thank you.', demo: 'write', go: ['memory/milestones', 'Write a milestone letter'] }],
    pitfalls: ['Trying to log everything. Three records a week is plenty at this age.', 'Comparing your baby to a chart average. Percentiles describe groups, not your child.', 'Leaving the health basics until there is a problem. Fill them in while things are calm.'],
    talk: ['What did we learn about their sleep this fortnight?', 'Which appointment is next, and who is taking them?', 'What is one moment from this month we want to remember?'] },

  { id: 'pre', from: 3, to: 4, ages: '3 to 4', name: 'Pre-school years', scene: 'pre', tag: 'Language, routine and independence',
    intro: 'Three- and four-year-olds are learning to talk in sentences, share, wait and dress themselves. Routines and tiny wins do more than any plan. This stage is also when the first checks and nursery or school forms begin.',
    matters: ['Predictable routines and a simple reward chart', 'Language and motor milestones, without pressure', 'A one-page info card for nursery, the childminder or a sitter'],
    case: { title: 'Case study: Jide, 3 and a half', family: 'Kemi and Ben, with a nursery place starting in September', intro: 'Mornings were a battle and Jide was late to talk. Kemi did not want to over-worry. This is how they used the app across one term.',
      beats: [
        { when: 'Week 1', title: 'One routine, drawn together', text: 'They built a three-step morning (clothes, breakfast, shoes) and Jide chose the order. Stickers, not shouting, marked each step.', go: ['routine/routine', 'Daily Routine Builder'] },
        { when: 'Week 3', title: 'The sticker chart works because it is visible', text: 'Five stickers earned a trip to the park. Jide checked the chart himself before Kemi mentioned it.', go: ['routine/sticker', 'Sticker Chart'] },
        { when: 'Month 2', title: 'Milestones put worry in proportion', text: 'Ben ticked the early-years milestones and saw that speech was emerging, with the 2-year review already done. They added a note for the health visitor and stopped searching online at midnight.', go: ['lifestages/early', 'Early Years Milestones'] },
        { when: 'Month 3', title: 'Nursery gets a one-pager', text: 'Kemi printed the Child Info Card with allergies, medicines, pick-up names and what comforts Jide, filled in from the Health Vault.', go: ['lifestages/infocard', 'Child Info Card'] },
        { when: 'End of term', title: 'A review in ten minutes', text: 'They did a monthly review together: what worked, what is next. One goal for the month: Jide puts his own shoes on.', go: ['review/monthly', 'Monthly Review'] }],
      outcome: 'Mornings dropped from forty stressful minutes to twenty. The nursery keyworker said the info card was the best they had seen.', lesson: 'Make routines visible and let the child own a piece. Print once, use everywhere.' },
    tutorial: [
      { title: 'Build a three-step routine', text: 'Pick only three steps and let your child choose the order. Add pictures if they cannot read. Keep it to the same times every day for a fortnight.', demo: 'ticks', go: ['routine/routine', 'Build the routine'] },
      { title: 'Start a sticker chart', text: 'One sticker per completed routine. Agree the reward in advance and keep it small and soon. Stop the chart when the habit sticks.', demo: 'calendar', go: ['routine/sticker', 'Open the sticker chart'] },
      { title: 'Check milestones lightly', text: 'Tick what you have seen and leave the rest. If something has not appeared well after the typical age, note it for your health visitor or GP.', demo: 'bars', go: ['lifestages/early', 'Check milestones'] },
      { title: 'Print the info card', text: 'Fill the details only you know. Allergies and medicines come from the Health Vault. Print it and hand it over with a short chat.', demo: 'write', go: ['lifestages/infocard', 'Make the card'] }],
    pitfalls: ['Too many rules at once. Pick one habit a fortnight.', 'Using stickers as bribes in the moment. Agree the reward beforehand.', 'Treating milestone ages as deadlines. They are typical, not required.'],
    talk: ['What was the best part of your day?', 'Which job did you do all by yourself today?', 'What shall we put on the chart next?'] },

  { id: 'early', from: 5, to: 7, ages: '5 to 7', name: 'Early school years', scene: 'early', tag: 'Reading, habits and kindness',
    intro: 'School begins. The foundations here are reading, a bedtime that protects sleep, small chores and kind habits. Curiosity matters more than grades. Parents often feel pressure too early.',
    matters: ['Reading a little every day and talking about books', 'Small jobs that build responsibility', 'A good relationship with the teacher from the start'],
    case: { title: 'Case study: Maya, 6', family: 'Priya and Sam, two working parents with a younger brother', intro: 'Maya was a reluctant reader and her parents were comparing her to classmates. They reframed the year around habits rather than levels.',
      beats: [
        { when: 'Week 1', title: 'Read for ten minutes, log it', text: 'They logged each book with a star rating and one sentence. The log, not a lecture, made reading feel like progress.', go: ['learning/reading', 'Reading Tracker'] },
        { when: 'Week 2', title: 'A level, not a label', text: 'The Reading Level log showed she was just below the school band for fluency, strong on understanding. The fix was rereading favourites aloud.', go: ['learning/readlevel', 'Reading Level Log'] },
        { when: 'Month 1', title: 'Chores she is proud of', text: 'Setting the table and feeding the cat. The chore chart tracked mastery so a job could be upgraded when it was easy.', go: ['routine/chores', 'Chore Chart'] },
        { when: 'Month 2', title: 'Praise that names the effort', text: 'The positive reinforcement log pushed Priya to say "you kept trying that word" rather than "clever girl".', go: ['routine/praise', 'Positive Reinforcement Log'] },
        { when: 'Term end', title: 'Parents evening, prepared', text: 'They wrote three questions and recorded the teacher\'s targets and the actions agreed.', go: ['academic/meetings', 'Parent-Teacher Notes'] }],
      outcome: 'Maya finished twelve books in a term and moved up a band by Easter, mainly because she asked to read.', lesson: 'Track the habit and the effort. Levels follow.' },
    tutorial: [
      { title: 'Make reading a ritual', text: 'Same time and same spot every day. Log the title, one favourite part and a star rating. Let your child do the stars.', demo: 'ticks', go: ['learning/reading', 'Start the reading log'] },
      { title: 'Choose two or three chores', text: 'Pick jobs that match the age, show how, then step back. Mark mastery honestly: needs help, doing it, owns it.', demo: 'calendar', go: ['routine/chores', 'Choose chores'] },
      { title: 'Set one monthly goal', text: 'One or two goals across the ten life areas is plenty. Write one sentence for each and check in mid-month.', demo: 'ring', go: ['goal-planning/monthly', 'Write monthly goals'] },
      { title: 'Prepare for parents evening', text: 'Write three questions, then record what you learned and any action. It changes the conversation from "how is she?" to "how do we help?"', demo: 'write', go: ['academic/meetings', 'Prepare the meeting'] }],
    pitfalls: ['Comparing levels with classmates.', 'Rewarding results instead of effort.', 'Packing every after-school hour. Free play is learning.'],
    talk: ['What book would you read again?', 'What was hard today and what did you try?', 'Who did you help at school this week?'] },

  { id: 'middle', from: 8, to: 11, ages: '8 to 11', name: 'Primary years', scene: 'middle', tag: 'Owning habits, spotting wobbles early',
    intro: 'Children start owning their planning. This is the best age to teach habits, because they still want your help and they are old enough to set a goal. Gaps in maths or reading can quietly grow here, so a light-touch tracker pays for itself.',
    matters: ['Habits the child ticks themselves', 'Tracking each subject so a slide shows early', 'Curiosity projects, money basics and friendships'],
    case: { title: 'Case study: Omar, 10', family: 'Hana and Karim, with Omar the middle of three', intro: 'Omar\'s maths marks drifted from the high 80s to the low 70s over two terms, and nobody quite noticed. The tracker made it visible before secondary school.',
      beats: [
        { when: 'Week 1', title: 'Every subject in one place', text: 'Hana entered the last two terms\' marks. The Grade Tracker showed maths as an amber arrow trending down, English and science steady.', go: ['academic/grades', 'Grade Tracker'] },
        { when: 'Week 2', title: 'A conversation, not a telling-off', text: 'They looked at the chart together. Omar said he had stopped understanding fractions and was too embarrassed to ask.', go: ['academic/meetings', 'Parent-Teacher Notes'] },
        { when: 'Month 1', title: 'A small plan with a date', text: 'Fifteen minutes of fractions three evenings a week, in the homework planner, with Omar choosing the evenings.', go: ['academic/homework', 'Homework Planner'] },
        { when: 'Month 1', title: 'A habit he owns', text: 'He added "maths practice" to his own habit tracker and coloured each day in. The colour streak mattered more than any reminder.', go: ['goal-planning/habits', 'Habit Tracker'] },
        { when: 'Month 3', title: 'Back on track', text: 'The next test came back at 81% and the arrow turned green. They kept the habit and added a reward menu.', go: ['routine/sticker', 'Reward menu'] }],
      outcome: 'Omar started secondary school with fractions secure and, more importantly, knowing that asking for help is a normal move.', lesson: 'A visible trend turns a vague worry into a small plan. Let the child own the habit.' },
    tutorial: [
      { title: 'Log marks as they arrive', text: 'Add each test, quiz or report grade to the Grade Tracker. Set a threshold, say 70%, and the tracker will flag subjects heading below it.', demo: 'bars', go: ['academic/grades', 'Open Grade Tracker'] },
      { title: 'Give them a habit tracker', text: 'Three habits, tap to tick. The calendar colours in. The child owns it; you only look at it on Sundays.', demo: 'calendar', go: ['goal-planning/habits', 'Set habits'] },
      { title: 'Start a curiosity project', text: 'Turn an obsession (sharks, trains, Minecraft) into six weeks of reading, media and a hands-on make. Learning feels like play.', demo: 'ticks', go: ['learning/dive', 'Plan a deep dive'] },
      { title: 'Introduce money', text: 'A small weekly allowance with save, give and spend jars teaches more than any lecture.', demo: 'ring', go: ['finance/allowance', 'Open the allowance tracker'] }],
    pitfalls: ['Reacting to one bad mark. Look for a pattern over three.', 'Doing the plan for the child. Ask what they will try.', 'Letting screens fill every gap. Agree the rules together.'],
    talk: ['Which subject feels easiest and hardest right now?', 'What is one thing you want to get better at this month?', 'How are things with your friends?'] },

  { id: 'teen', from: 12, to: 14, ages: '12 to 14', name: 'Early teens', scene: 'teen', tag: 'Independence, safety and honest conversations',
    intro: 'Pressure rises and so does independence. Phones, friendship groups, puberty and the first big subject choices all arrive together. You move from manager to coach; the teen starts to lead.',
    matters: ['An agreed online agreement and open channels to talk', 'Study systems and exam planning that the teen can run', 'Confidence, friendships and honest conversations about the body and feelings'],
    case: { title: 'Case study: Lena, 13', family: 'Mia and Jonas, with Lena in Year 8', intro: 'A nasty group chat was upsetting Lena and she had gone quiet. Her parents had been careful never to threaten to take her phone away, and she came to them. Here is what followed.',
      beats: [
        { when: 'Day 1', title: 'She tells them', text: 'Lena showed her mum the messages. Mia thanked her first, then logged it in the online safety log with what happened and who was involved.', go: ['lifestages/digital', 'Online Safety Log'] },
        { when: 'Day 3', title: 'The school is told, calmly', text: 'They screenshotted the chat, spoke to the form tutor and recorded the school\'s response in the incident section.', go: ['lifestages/digital', 'Incident log'] },
        { when: 'Week 2', title: 'A family agreement, written together', text: 'Not rules from above. Lena chose three, her parents chose three, and the phone charges in the kitchen overnight for everyone.', go: ['lifestages/digital', 'Family agreement'] },
        { when: 'Month 1', title: 'Rehearsing the hard moment', text: 'In the Peer Pressure Journal Lena wrote exactly what she would say if invited into a chat like that again, and a way to leave politely.', go: ['social/peer', 'Peer Pressure Journal'] },
        { when: 'Month 2', title: 'Options for next year', text: 'With GCSE choices coming, they used the pathways planner to note her interests and what each subject would open or close.', go: ['lifestages/pathways', 'Subjects & Careers'] }],
      outcome: 'Lena left the chat and stayed friends with two of its members. Her parents said the main change was that she now tells them things first.', lesson: 'When a teen tells you something hard, reward the telling. The records are for patterns and conversations, not surveillance.' },
    tutorial: [
      { title: 'Write the family online agreement', text: 'Open the Online Safety log and tick the items you agree. Add the devices and accounts. Review it every term. Keep it two-way: parents follow the rules too.', demo: 'chat', go: ['lifestages/digital', 'Write the agreement'] },
      { title: 'Build the exam prep calendar', text: 'Enter exam dates and subjects. ORCHARDS builds the day-by-day revision plan backwards from the date and the teen ticks days off.', demo: 'calendar', go: ['academic/exams', 'Build the calendar'] },
      { title: 'Read the adolescence guide together', text: 'It covers what changes and what helps, with a conversation log and a private monthly check-in the teen answers on their own.', demo: 'write', go: ['lifestages/teen', 'Open the guide'] },
      { title: 'Check confidence monthly', text: 'Five quick ratings across social settings. It takes two minutes and shows where support would help.', demo: 'ring', go: ['social/confidence', 'Check confidence'] }],
    pitfalls: ['Threatening to remove devices when a teen discloses a problem. They will stop telling you.', 'Reading the child\'s private check-in. It is theirs.', 'Planning for them. Ask what they want and offer the system.'],
    talk: ['Is anything online making you feel uncomfortable?', 'What are you most looking forward to and most worried about next year?', 'How can I help without taking over?'] },

  { id: 'late', from: 15, to: 18, ages: '15 to 18', name: 'Mid to late teens', scene: 'late', tag: 'The runway to adulthood',
    intro: 'Exams, work, money, driving and university all arrive in a three-year window. The teen should lead and you consult. ORCHARDS becomes their planning and evidence tool as much as yours.',
    matters: ['Deadlines for exams, applications and tests, backwards from the date', 'Money, part-time work and real independence skills', 'Documents and records that will be needed at 18'],
    case: { title: 'Case study: Daniel, 17', family: 'Folake and Tobi, with Daniel in Year 12', intro: 'Daniel wanted to study engineering, earn some money, learn to drive and keep his grades up. His parents wanted to help without nagging. He ran the plan; they asked for a monthly twenty-minute check-in.',
      beats: [
        { when: 'September', title: 'The big date, planned backwards', text: 'The university application deadline went into Milestone Countdown. 26 weeks, with readiness scores each month.', go: ['goal-planning/milestone', 'Milestone Countdown'] },
        { when: 'October', title: 'A shortlist and open days', text: 'He listed five courses, scored them, booked two open days and saved the personal statement drafts in one place.', go: ['lifestages/uni', 'University Planner'] },
        { when: 'November', title: 'A weekend job, logged', text: 'Shifts, pay and what he learned at the garage. It went into the fund planner and his CV later.', go: ['lifestages/jobs', 'Part-Time Work Log'] },
        { when: 'January', title: 'Provisional licence and a cost plan', text: 'He worked out lessons and test fees, and set a saving target from his wages.', go: ['lifestages/driving', 'Driving Planner'] },
        { when: 'March', title: 'ID, passport and consent', text: 'His parents recorded passport and ID expiry dates in the Documents vault, with reminders 120 days ahead.', go: ['lifestages/idvault', 'Family Documents & ID'] }],
      outcome: 'Daniel submitted on time, passed his theory test and had £1,100 saved. The monthly check-in replaced a lot of daily nagging.', lesson: 'Plan backwards from the date, let the teen own the system, and keep the parent role to a short regular review.' },
    tutorial: [
      { title: 'Plan backwards to the big date', text: 'Enter the date (exam, application, move). The countdown splits it into weekly steps and a readiness score so you can see slippage early.', demo: 'bars', go: ['goal-planning/milestone', 'Start a countdown'] },
      { title: 'Shortlist university or next steps', text: 'Use the planner for courses, deadlines, open days and drafts. It works just as well for apprenticeships and gap years: change the options, keep the method.', demo: 'ticks', go: ['lifestages/uni', 'Open the planner'] },
      { title: 'Log work and learn to save', text: 'Record each shift with pay. Add a savings goal and see what regular saving becomes in the fund planner.', demo: 'ring', go: ['lifestages/jobs', 'Log a job'] },
      { title: 'Collect the documents once', text: 'Passport, birth certificate, ID numbers, expiry dates and where originals are kept. Reminders catch expiry well before you need them.', demo: 'calendar', go: ['lifestages/idvault', 'Add documents'] }],
    pitfalls: ['Running the plan for them. If they will not lead, ask why.', 'Cramming. Build in rest days and sleep, which the tracker will show.', 'Waiting until August for documents and consent letters.'],
    talk: ['What would a good outcome look like to you, not to us?', 'What is one thing you want help with and one you do not?', 'What would you do if things did not go to plan?'] },

  { id: 'adult', from: 19, to: 25, ages: '19 to 25', name: 'Young adults', scene: 'adult', tag: 'Handing over the system',
    intro: 'Eighteen is not an end point. Between 19 and 25 your young adult takes full ownership of their records, money and plans, and you move from coach to consultant. The goal now is a clean hand-over, not more control.',
    matters: ['Giving them their own copy of their records', 'A shared understanding of money, housing and support', 'Reviewing together once or twice a year, by invitation'],
    case: { title: 'Case study: Amara, 21', family: 'Ngozi and Chidi, with Amara in her final year of university', intro: 'Amara was moving to a new city for her first job. Her parents wanted to help without hovering and to pass on the records they had kept since she was small.',
      beats: [
        { when: 'Month 1', title: 'Her records, her copy', text: 'They exported a full backup and printed an annual report. Ngozi gave Amara the file and asked her to decide what to keep.', go: ['reports', 'Reports & printing'] },
        { when: 'Month 2', title: 'Documents handed over', text: 'Passport, ID numbers and where originals are stored went to Amara with a short list of dates to watch.', go: ['lifestages/idvault', 'Family Documents & ID'] },
        { when: 'Month 3', title: 'A money plan she wrote herself', text: 'Rent, savings and a first investment. She used the wants vs needs sheet and then set up the future fund planner for herself.', go: ['finance/fund', 'Future Fund Planner'] },
        { when: 'Month 4', title: 'A travel and health basics check', text: 'Registered with a GP, noted her allergies and updated emergency contacts so a new housemate could help in a crisis.', go: ['health/contacts', 'Provider Contacts'] },
        { when: 'Year end', title: 'A letter back', text: 'Ngozi wrote a legacy letter: what she saw, what she hoped, and what she will leave alone. Amara wrote one to her future self.', go: ['memory/legacy', 'Legacy Letter'] }],
      outcome: 'Amara runs her own plan now. Her parents are invited to a review twice a year and say it is the best conversation of the year.', lesson: 'The best hand-over is invited, complete and unpressured. Keep the relationship bigger than the app.' },
    tutorial: [
      { title: 'Back up and hand over records', text: 'Export a backup from the sidebar and print the annual report. Give your young adult their copy; it holds goals, health and memories.', demo: 'ticks', go: ['reports', 'Print the annual report'] },
      { title: 'Document the essentials', text: 'IDs, passport, driving licence and insurance with expiry dates. Share where originals are and who to call.', demo: 'calendar', go: ['lifestages/idvault', 'Open the documents'] },
      { title: 'Build their money foundation', text: 'Use the future fund planner to see what regular saving becomes, and the investing journal to learn terms by explaining them.', demo: 'bars', go: ['finance/fund', 'Plan the fund'] },
      { title: 'Write the letters', text: 'The legacy letter is the last output of the system: an honest, evidence-based letter from parent to adult child. Schedule a review twice a year, by invitation.', demo: 'write', go: ['memory/legacy', 'Open the legacy letter'] }],
    pitfalls: ['Holding on to the records. They belong to the young person.', 'Using money or housing to control decisions.', 'Treating the app as a report on them. Make it theirs.'],
    talk: ['What do you want from us from now on, and what not?', 'What would you like us to keep an eye on in an emergency?', 'What is one thing you are proud of that we have not said?'] },
];

// Spiritual Development: one tutorial step, one thing that matters and one conversation starter for each stage.
const SPIRIT = {
  baby: { step: { title: 'Start one small ritual', text: 'A thank-you at the table or a quiet blessing at bedtime. At this age it is the rhythm, not the words, that the child takes in. Write it in Family Rituals so it survives a busy month.', demo: 'ticks', go: ['spiritual/family', 'Open Family Rituals'] }, matters: 'One small, repeated moment of calm and thanks', talk: 'What is one moment this week we were all thankful for?' },
  pre: { step: { title: 'Notice wonder out loud', text: 'When your child stares at the stars or a snail, name it: "That is amazing." Then write the moment on a postcard. Awe is where a spiritual life often begins.', demo: 'write', go: ['spiritual/wonder', 'Make a wonder postcard'] }, matters: 'Noticing wonder together and saying thank you', talk: 'What was the best thing you saw outside today?' },
  early: { step: { title: 'Catch the big questions and learn a first verse', text: 'Write down the questions they ask at bedtime, before you answer. If your family uses the Bible, schedule one short verse: it is learned over a few days and reviewed after 1, 3, 7, 14 and 30 days.', demo: 'calendar', go: ['spiritual/questions', 'Open the question board'] }, matters: 'Honest answers to big questions, and a gentle daily moment of quiet', talk: 'What is a question you have been wondering about?' },
  middle: { step: { title: 'Plan the reading, the verses and the milestones', text: 'Set a Bible reading plan (a Gospel, a Testament or the whole Bible), schedule a passage to memorise, and look at the milestones ahead for your tradition with its preparation checklist.', demo: 'calendar', go: ['spiritual/bible', 'Open Bible Reading'] }, matters: 'A steady practice, a community they feel at home in, and adults who are checked', talk: 'Which part of what we do as a family would you keep?' },
  teen: { step: { title: 'Make room for doubt', text: 'Teens test what they were taught. Open the question board together, let them write their own creed, and know where the doubt, grief and forgiveness pages are before you need them.', demo: 'chat', go: ['spiritual/hard', 'Open Hard Questions'] }, matters: 'Listening to doubt without fear, and a trusted adult beyond the family', talk: 'What do you believe, and what are you not sure about yet?' },
  late: { step: { title: 'Let them lead', text: 'By now the record should be theirs. They write their beliefs, name their mentors and decide which practices to keep. Your role is to listen and to stay curious.', demo: 'write', go: ['spiritual/questions', 'Open their beliefs page'] }, matters: 'Ownership of their own beliefs, and mentors they choose', talk: 'Which of our family practices will you keep, change or leave, and why?' },
  adult: { step: { title: 'Hand over the spiritual record', text: 'It belongs to the young person now. They can keep, edit or archive it. Offer, never insist.', demo: 'ticks', go: ['spiritual/questions', 'Open the record'] }, matters: 'Respecting their path, even where it differs from yours', talk: 'What would you like from us here, and what would you rather we left alone?' },
};
GUIDE.forEach(g => { const x = SPIRIT[g.id]; if (x) { g.tutorial.push(x.step); g.matters.push(x.matters); g.talk.push(x.talk); } });
export const stageForAge = age => GUIDE.find(s => age >= s.from && age <= s.to) || GUIDE[GUIDE.length - 1];
