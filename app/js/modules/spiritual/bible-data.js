// The 66 books of the Protestant Bible: section, chapter count and abbreviation. No Bible text is stored here: families use whichever translation they own.
const B = (name, ch, ab, sec) => ({ name, ch, ab, sec });
export const BOOKS = [
  B('Genesis', 50, 'Gen', 'Law'), B('Exodus', 40, 'Exod', 'Law'), B('Leviticus', 27, 'Lev', 'Law'), B('Numbers', 36, 'Num', 'Law'), B('Deuteronomy', 34, 'Deut', 'Law'),
  B('Joshua', 24, 'Josh', 'History'), B('Judges', 21, 'Judg', 'History'), B('Ruth', 4, 'Ruth', 'History'), B('1 Samuel', 31, '1 Sam', 'History'), B('2 Samuel', 24, '2 Sam', 'History'), B('1 Kings', 22, '1 Kgs', 'History'), B('2 Kings', 25, '2 Kgs', 'History'), B('1 Chronicles', 29, '1 Chr', 'History'), B('2 Chronicles', 36, '2 Chr', 'History'), B('Ezra', 10, 'Ezra', 'History'), B('Nehemiah', 13, 'Neh', 'History'), B('Esther', 10, 'Esth', 'History'),
  B('Job', 42, 'Job', 'Wisdom'), B('Psalms', 150, 'Ps', 'Wisdom'), B('Proverbs', 31, 'Prov', 'Wisdom'), B('Ecclesiastes', 12, 'Eccl', 'Wisdom'), B('Song of Solomon', 8, 'Song', 'Wisdom'),
  B('Isaiah', 66, 'Isa', 'Prophets'), B('Jeremiah', 52, 'Jer', 'Prophets'), B('Lamentations', 5, 'Lam', 'Prophets'), B('Ezekiel', 48, 'Ezek', 'Prophets'), B('Daniel', 12, 'Dan', 'Prophets'), B('Hosea', 14, 'Hos', 'Prophets'), B('Joel', 3, 'Joel', 'Prophets'), B('Amos', 9, 'Amos', 'Prophets'), B('Obadiah', 1, 'Obad', 'Prophets'), B('Jonah', 4, 'Jonah', 'Prophets'), B('Micah', 7, 'Mic', 'Prophets'), B('Nahum', 3, 'Nah', 'Prophets'), B('Habakkuk', 3, 'Hab', 'Prophets'), B('Zephaniah', 3, 'Zeph', 'Prophets'), B('Haggai', 2, 'Hag', 'Prophets'), B('Zechariah', 14, 'Zech', 'Prophets'), B('Malachi', 4, 'Mal', 'Prophets'),
  B('Matthew', 28, 'Matt', 'Gospels'), B('Mark', 16, 'Mark', 'Gospels'), B('Luke', 24, 'Luke', 'Gospels'), B('John', 21, 'John', 'Gospels'), B('Acts', 28, 'Acts', 'History'),
  B('Romans', 16, 'Rom', 'Letters'), B('1 Corinthians', 16, '1 Cor', 'Letters'), B('2 Corinthians', 13, '2 Cor', 'Letters'), B('Galatians', 6, 'Gal', 'Letters'), B('Ephesians', 6, 'Eph', 'Letters'), B('Philippians', 4, 'Phil', 'Letters'), B('Colossians', 4, 'Col', 'Letters'), B('1 Thessalonians', 5, '1 Thess', 'Letters'), B('2 Thessalonians', 3, '2 Thess', 'Letters'), B('1 Timothy', 6, '1 Tim', 'Letters'), B('2 Timothy', 4, '2 Tim', 'Letters'), B('Titus', 3, 'Titus', 'Letters'), B('Philemon', 1, 'Phlm', 'Letters'), B('Hebrews', 13, 'Heb', 'Letters'), B('James', 5, 'Jas', 'Letters'), B('1 Peter', 5, '1 Pet', 'Letters'), B('2 Peter', 3, '2 Pet', 'Letters'), B('1 John', 5, '1 John', 'Letters'), B('2 John', 1, '2 John', 'Letters'), B('3 John', 1, '3 John', 'Letters'), B('Jude', 1, 'Jude', 'Letters'),
  B('Revelation', 22, 'Rev', 'Prophecy'),
];
BOOKS.forEach((b, i) => { b.i = i; b.test = i < 39 ? 'Old Testament' : 'New Testament'; });
export const BOOK = Object.fromEntries(BOOKS.map(b => [b.name, b]));
export const TOTAL_CHAPTERS = BOOKS.reduce((s, b) => s + b.ch, 0); // 1189
export const OT_CHAPTERS = BOOKS.slice(0, 39).reduce((s, b) => s + b.ch, 0); // 929
export const TRANSLATIONS = ['KJV', 'NKJV', 'NIV', 'ESV', 'NLT', 'CSB', 'NASB', 'NIrV', 'The Message', 'Other'];
export const SCOPES = [['Whole Bible', 0, 65], ['Old Testament', 0, 38], ['New Testament', 39, 65], ['The Gospels', 39, 42], ['Wisdom books', 17, 21], ['Psalms and Proverbs', 18, 19]];
export const SCHEDULE_DAYS = ['Every day', 'Monday to Saturday', 'Weekdays only'];
// A passage as a reference: "John 3:16-17", "Psalm 23", "Psalm 23:1-6".
export const ref = (book, ch, a, b) => `${book === 'Psalms' ? 'Psalm' : book} ${ch}${a ? ':' + a + (b && b !== a ? '-' + b : '') : ''}`;
// Every chapter of a scope, in order, as [bookIndex, chapter].
export function chaptersOf(scope) {
  const out = [];
  if (typeof scope === 'string' && scope.startsWith('book:')) { const b = BOOK[scope.slice(5)]; if (b) for (let c = 1; c <= b.ch; c++) out.push([b.i, c]); return out; }
  const s = SCOPES.find(x => x[0] === scope) || SCOPES[0];
  for (let i = s[1]; i <= s[2]; i++) for (let c = 1; c <= BOOKS[i].ch; c++) out.push([i, c]);
  return out;
}
