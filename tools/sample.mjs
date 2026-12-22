// What the app shows in the website's pictures of it: made-up people, never anyone's own words.
const pad = (n) => String(n).padStart(2, "0");
const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = new Date();
const back = (n) => { const d = new Date(now); d.setDate(d.getDate() - n); return d; };
const minutesAgo = (m) => new Date(now.getTime() - m * 60000).toISOString();

const MOODS = ["grateful", "peaceful", "anxious", "hopeful", "peaceful", "seeking", "happy"];
const days = {};
for (let i = 40; i >= 0; i--) {
  const parts = i ? ["checkin", "verse", "word", "prayer", "step", "adriel"] : ["checkin", "verse", "word"], mood = i ? MOODS[i % 7] : "peaceful";
  days[dayOf(back(i))] = { wordSeconds: 120, prayed: i > 0, companion: i ? 2 : 0, stories: 0, mood, checkins: [mood], parts };
}

const day = {
  verse: { book: "John", bookId: "JHN", chapter: 14, verse: 27, why: "Peace is a gift to keep, not a mood to chase.", text: "Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful.", translation: "ENGWEBP" },
  word: { text: "Calm days are easy to rush past. Jesus calls His peace a gift, something He leaves with you on purpose. Notice it today, and say thank you for it.", close: "Quiet is a place He meets you too.", from: "John 14:27" },
  prayer: { cap: "For a still day", text: "Lord, thank You for this quiet. Keep my heart steady in You, and let Your peace go with me into every conversation today. Amen." },
  step: { cap: "This afternoon", text: "Take five minutes outside without your phone and thank God for what you see.", note: "Five minutes is plenty." },
  adriel: "What’s bringing you peace today?",
};

const says = (id, role, content, ago, verse = null, suggestions = []) => ({ id, role, content, timestamp: minutesAgo(ago), ...(role === "assistant" ? { parts: { text: content, verse, after: "", prayer: "", suggestions } } : {}) });
const chat = [
  says("1", "user", "My dad’s surgery is on Thursday. I can’t stop thinking about it.", 9),
  says("2", "assistant", "Oh, that’s close now, and the waiting is awful. Is anyone going with you?", 8),
  says("3", "user", "My sister is. I just don’t know how to pray about it.", 6),
  says("4", "assistant", "I’m glad she’ll be there. Say it to God the way you said it to me; Philippians 4 says to bring Him the very thing you’re anxious about.", 5, { book: "Philippians", bookId: "PHP", chapter: 4, verse: 6 }, ["Help me pray it", "What comes after?"]),
];

/** The same phone in the morning, before the day has begun. */
export const BEFORE = { "@abide_journey_v1": { days: Object.fromEntries(Object.entries(days).filter(([k]) => k !== dayOf(now))) } };

/** As the app keeps it on a phone. */
export const KEPT = {
  "@abide_journey_v1": { days },
  [`@adriel_day_${dayOf(now)}_peaceful`]: { day },
  "@adriel_chat": chat,
  secure_secure_user_profile: { name: "Grace", faith_stage: "growing", goals: [] },
  "@adriel_ai_v1": { on: true, version: "2026-12-22", sent: true },
  "@abide_translation": "ENGWEBP",
  hasCompletedOnboarding: "true",
};
