import { CATEGORIES, LIMITS } from './constants.js';
import { seedData, webSeedData } from './seed.js';

/**
 * LocalStorage data layer.
 *
 * Everything for this site lives under ONE versioned key in the browser's
 * LocalStorage. There is no backend, database, or API involved.
 * Shape:
 * {
 *   version: 1,
 *   seedVersion: 2,  // which seed content has been merged into this data
 *   profile: { name, bio, avatar },          // avatar = data URL or ''
 *   questions: [...], answers: [...],
 *   likedQuestions: [id], likedAnswers: [id], bookmarks: [id],
 *   reports: [{ id, targetType, targetId, reason, createdAt }],
 *   recentlyViewed: [questionId],
 *   theme: 'light' | 'dark',
 * }
 */

const STORAGE_KEY = 'quoralite-data-v1';
export const DATA_VERSION = 1;
// Seed content version. v1 = 8 sample Q&A; v2 adds the 200 web
// development interview Q&A. Existing visitors' data (no seedVersion,
// treated as 0/1) gets the new seed content merged in exactly once.
export const SEED_VERSION = 2;

export function emptyData() {
  return {
    version: DATA_VERSION,
    seedVersion: SEED_VERSION,
    profile: { name: '', bio: '', avatar: '' },
    questions: [],
    answers: [],
    likedQuestions: [],
    likedAnswers: [],
    bookmarks: [],
    reports: [],
    recentlyViewed: [],
    theme: 'light',
  };
}

export function seededData() {
  const { questions, answers } = seedData();
  return { ...emptyData(), questions, answers };
}

// ---------- validation / sanitisation helpers ----------

const isPlainObject = (v) =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const cleanString = (v, max) =>
  typeof v === 'string' ? v.slice(0, max) : '';

const cleanIdArray = (v) =>
  Array.isArray(v)
    ? [...new Set(v.filter((x) => typeof x === 'string' && x.length <= 100))]
    : [];

const cleanLikes = (v) =>
  Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

const cleanDate = (v) =>
  typeof v === 'string' && !Number.isNaN(Date.parse(v))
    ? v
    : new Date().toISOString();

function cleanQuestion(q) {
  if (!isPlainObject(q) || typeof q.id !== 'string' || !q.id) return null;
  if (typeof q.title !== 'string' || !q.title.trim()) return null;
  return {
    id: q.id.slice(0, 100),
    title: cleanString(q.title, LIMITS.storedTitleMax),
    description: cleanString(q.description, LIMITS.storedDescriptionMax),
    category: CATEGORIES.includes(q.category) ? q.category : 'General Knowledge',
    tags: Array.isArray(q.tags)
      ? q.tags
          .filter((t) => typeof t === 'string')
          .slice(0, LIMITS.maxTags)
          .map((t) => t.slice(0, LIMITS.tagMaxLength))
      : [],
    authorId: cleanString(q.authorId, 100) || 'unknown',
    authorName: cleanString(q.authorName, LIMITS.nameMax) || 'Anonymous',
    createdAt: cleanDate(q.createdAt),
    likes: cleanLikes(q.likes),
  };
}

function cleanAnswer(a) {
  if (!isPlainObject(a) || typeof a.id !== 'string' || !a.id) return null;
  if (typeof a.questionId !== 'string' || !a.questionId) return null;
  if (typeof a.body !== 'string' || !a.body.trim()) return null;
  return {
    id: a.id.slice(0, 100),
    questionId: a.questionId.slice(0, 100),
    body: cleanString(a.body, LIMITS.storedAnswerMax),
    authorId: cleanString(a.authorId, 100) || 'unknown',
    authorName: cleanString(a.authorName, LIMITS.nameMax) || 'Anonymous',
    createdAt: cleanDate(a.createdAt),
    likes: cleanLikes(a.likes),
  };
}

function cleanReport(r) {
  if (!isPlainObject(r) || typeof r.id !== 'string' || !r.id) return null;
  if (r.targetType !== 'question' && r.targetType !== 'answer') return null;
  if (typeof r.targetId !== 'string' || !r.targetId) return null;
  return {
    id: r.id.slice(0, 100),
    targetType: r.targetType,
    targetId: r.targetId.slice(0, 100),
    reason: cleanString(r.reason, LIMITS.reportReasonMax),
    createdAt: cleanDate(r.createdAt),
  };
}

/**
 * Validate + sanitise an unknown object into the app's data shape.
 * Unknown/dangerous fields are stripped. Returns null if the shape is
 * not recognisable at all.
 */
export function sanitizeData(raw) {
  if (!isPlainObject(raw)) return null;
  if (!Array.isArray(raw.questions) || !Array.isArray(raw.answers)) return null;

  const dedupeById = (items) => {
    const seen = new Set();
    return items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  };
  const questions = dedupeById(raw.questions.map(cleanQuestion).filter(Boolean));
  const questionIds = new Set(questions.map((q) => q.id));
  const answers = dedupeById(
    raw.answers
      .map(cleanAnswer)
      .filter((a) => a && questionIds.has(a.questionId)),
  );

  const profile = isPlainObject(raw.profile) ? raw.profile : {};
  const avatar =
    typeof profile.avatar === 'string' &&
    profile.avatar.startsWith('data:image/') &&
    profile.avatar.length < 500000
      ? profile.avatar
      : '';

  return {
    version: DATA_VERSION,
    // Preserve the stored seed version (absent in pre-v2 data => 0) so
    // mergeSeedData knows whether new seed content still needs merging.
    seedVersion:
      Number.isFinite(raw.seedVersion) && raw.seedVersion > 0
        ? Math.floor(raw.seedVersion)
        : 0,
    profile: {
      name: cleanString(profile.name, LIMITS.nameMax),
      bio: cleanString(profile.bio, LIMITS.bioMax),
      avatar,
    },
    questions,
    answers,
    likedQuestions: cleanIdArray(raw.likedQuestions).filter((id) =>
      questionIds.has(id),
    ),
    likedAnswers: cleanIdArray(raw.likedAnswers),
    bookmarks: cleanIdArray(raw.bookmarks).filter((id) => questionIds.has(id)),
    reports: Array.isArray(raw.reports)
      ? raw.reports.map(cleanReport).filter(Boolean)
      : [],
    recentlyViewed: cleanIdArray(raw.recentlyViewed)
      .filter((id) => questionIds.has(id))
      .slice(0, 10),
    theme: raw.theme === 'dark' ? 'dark' : 'light',
  };
}

/**
 * Merge newer seed content into existing data exactly once per seed
 * version. Adds missing web-interview questions/answers by id; never
 * touches profile, own posts, likes, bookmarks, reports or recently
 * viewed. Because the merge is gated on seedVersion (not run on every
 * load), seed items a user later deletes stay deleted.
 */
export function mergeSeedData(data) {
  if (!data || data.seedVersion >= SEED_VERSION) return data;
  const web = webSeedData();
  const questionIds = new Set(data.questions.map((q) => q.id));
  const answerIds = new Set(data.answers.map((a) => a.id));
  const newQuestions = web.questions.filter((q) => !questionIds.has(q.id));
  const allQuestionIds = new Set([...questionIds, ...newQuestions.map((q) => q.id)]);
  const newAnswers = web.answers.filter(
    (a) => !answerIds.has(a.id) && allQuestionIds.has(a.questionId),
  );
  return {
    ...data,
    seedVersion: SEED_VERSION,
    questions: [...data.questions, ...newQuestions],
    answers: [...data.answers, ...newAnswers],
  };
}

// ---------- load / save ----------

/** Load data; seed sample questions on first visit; fall back safely on corruption. */
export function loadData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const data = seededData();
      saveData(data);
      return data;
    }
    const parsed = sanitizeData(JSON.parse(raw));
    if (!parsed) throw new Error('Stored data has an unexpected shape.');
    const merged = mergeSeedData(parsed);
    if (merged !== parsed) saveData(merged);
    return merged;
  } catch (err) {
    console.warn('Could not load saved data, restoring samples:', err);
    const data = seededData();
    try {
      saveData(data);
    } catch {
      /* storage unavailable (private mode etc.) — app still works in memory */
    }
    return data;
  }
}

/** Persist data. Returns true on success, false if storage is full/blocked. */
export function saveData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.warn('Could not save data to LocalStorage:', err);
    return false;
  }
}

// ---------- export / import / reset ----------

export function exportData(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quoralite-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Parse + validate an imported JSON file's text. Throws with a friendly message. */
export function parseImportedData(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const clean = sanitizeData(parsed);
  if (!clean) {
    throw new Error(
      'That JSON does not look like QuoraLite data (missing questions/answers).',
    );
  }
  // An old backup (pre-200-questions) gains the new seed content too.
  return mergeSeedData(clean);
}

export function resetData() {
  const data = seededData();
  saveData(data);
  return data;
}
