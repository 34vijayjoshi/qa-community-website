import { CATEGORIES, LIMITS } from './constants.js';
import { seedData, webSeedData } from './seed.js';
import { sanitizeHtml } from './sanitize.js';
import { isValidImageDataUrl } from './validation.js';
import { emptyDrafts } from './drafts.js';
import { MAX_NOTIFICATIONS } from './notifications.js';

/**
 * LocalStorage data layer (data version 2).
 *
 * Everything lives under ONE key in the browser's LocalStorage — the same
 * key as v1, so existing visitors keep all their data. There is no
 * backend, database, or API. Shape:
 * {
 *   version: 2,
 *   seedVersion: 2,  // which seed content has been merged into this data
 *   profile: { name, bio, avatar },
 *   questions: [{ ..., format: 'text'|'html', images: [{id, src, alt}] }],
 *   answers:   [{ ..., format: 'text'|'html', images: [...] }],
 *   likedQuestions, likedAnswers, bookmarks, reports, recentlyViewed,
 *   follows: { categories: [], tags: [], authors: [{id, name}] },
 *   notifications: [{ id, type, title, message, link, read, createdAt }],
 *   drafts: { question: {...}|null, answers: { [questionId]: {...} } },
 *   badges: { [badgeId]: earnedAtIso },
 *   theme: 'light' | 'dark',
 * }
 *
 * MIGRATION: sanitizeData() accepts every older shape (v1, pre-seedVersion,
 * imported backups) and fills new fields with safe defaults. It never
 * deletes recognisable user content. Rich-text HTML is re-sanitised and
 * image data URLs re-validated on every load/import.
 */

const STORAGE_KEY = 'quoralite-data-v1'; // unchanged from v1 on purpose
export const DATA_VERSION = 2;
// Seed content version. v1 = 8 sample Q&A; v2 adds the 200 web
// development interview Q&A. Unchanged in this upgrade: no new seed
// content, so deleted seed items stay deleted.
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
    follows: { categories: [], tags: [], authors: [] },
    notifications: [],
    drafts: emptyDrafts(),
    badges: {},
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

const cleanFormat = (v) => (v === 'html' ? 'html' : 'text');

/** Rich-text bodies are ALWAYS re-sanitised; plain text passes through. */
function cleanBody(body, format, max) {
  const raw = cleanString(body, max);
  return format === 'html' ? sanitizeHtml(raw) : raw;
}

function cleanImages(images) {
  if (!Array.isArray(images)) return [];
  return images
    .filter((img) => isPlainObject(img) && isValidImageDataUrl(img.src))
    .slice(0, LIMITS.maxImagesPerPost)
    .map((img, idx) => ({
      id: cleanString(img.id, 100) || `img-${idx}`,
      src: img.src,
      alt: cleanString(img.alt, LIMITS.imageAltMax),
    }));
}

function cleanQuestion(q) {
  if (!isPlainObject(q) || typeof q.id !== 'string' || !q.id) return null;
  if (typeof q.title !== 'string' || !q.title.trim()) return null;
  const format = cleanFormat(q.format);
  return {
    id: q.id.slice(0, 100),
    title: cleanString(q.title, LIMITS.storedTitleMax),
    description: cleanBody(q.description, format, LIMITS.storedDescriptionMax),
    format,
    images: cleanImages(q.images),
    category: CATEGORIES.includes(q.category) ? q.category : 'General Knowledge',
    tags: Array.isArray(q.tags)
      ? [...new Set(q.tags.filter((t) => typeof t === 'string'))]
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
  const format = cleanFormat(a.format);
  return {
    id: a.id.slice(0, 100),
    questionId: a.questionId.slice(0, 100),
    body: cleanBody(a.body, format, LIMITS.storedAnswerMax),
    format,
    images: cleanImages(a.images),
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

function cleanFollows(raw) {
  const f = isPlainObject(raw) ? raw : {};
  const authors = Array.isArray(f.authors)
    ? f.authors
        .filter((a) => isPlainObject(a) && typeof a.id === 'string' && a.id)
        .map((a) => ({
          id: a.id.slice(0, 100),
          name: cleanString(a.name, LIMITS.nameMax) || 'Anonymous',
        }))
    : [];
  const dedupeAuthors = [...new Map(authors.map((a) => [a.id, a])).values()];
  return {
    categories: cleanIdArray(f.categories).filter((c) => CATEGORIES.includes(c)),
    tags: cleanIdArray(f.tags).map((t) => t.slice(0, LIMITS.tagMaxLength)),
    authors: dedupeAuthors,
  };
}

function cleanNotifications(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((n) => isPlainObject(n) && typeof n.id === 'string' && n.id)
    .slice(0, MAX_NOTIFICATIONS)
    .map((n) => ({
      id: n.id.slice(0, 100),
      type: cleanString(n.type, 40) || 'info',
      title: cleanString(n.title, 120),
      message: cleanString(n.message, 300),
      link:
        typeof n.link === 'string' && n.link.startsWith('#/')
          ? n.link.slice(0, 200)
          : '',
      read: n.read === true,
      createdAt: cleanDate(n.createdAt),
    }));
}

function cleanDraftBody(draft, bodyKey, max) {
  if (!isPlainObject(draft)) return null;
  const format = cleanFormat(draft.format);
  return {
    [bodyKey]: cleanBody(draft[bodyKey], format, max),
    format,
    images: cleanImages(draft.images),
    updatedAt: cleanDate(draft.updatedAt),
  };
}

function cleanDrafts(raw, questionIds) {
  const d = isPlainObject(raw) ? raw : {};
  let question = null;
  if (isPlainObject(d.question)) {
    const base = cleanDraftBody(d.question, 'description', LIMITS.storedDescriptionMax);
    question = {
      ...base,
      title: cleanString(d.question.title, LIMITS.storedTitleMax),
      category: CATEGORIES.includes(d.question.category)
        ? d.question.category
        : CATEGORIES[0],
      tagsInput: cleanString(d.question.tagsInput, 300),
    };
  }
  const answers = {};
  if (isPlainObject(d.answers)) {
    for (const [questionId, draft] of Object.entries(d.answers)) {
      if (!questionIds.has(questionId)) continue;
      const cleaned = cleanDraftBody(draft, 'body', LIMITS.storedAnswerMax);
      if (cleaned) answers[questionId.slice(0, 100)] = cleaned;
    }
  }
  return { question, answers };
}

function cleanBadges(raw) {
  if (!isPlainObject(raw)) return {};
  const out = {};
  for (const [id, earnedAt] of Object.entries(raw)) {
    if (typeof id === 'string' && id.length <= 60) out[id] = cleanDate(earnedAt);
  }
  return out;
}

/**
 * Validate + sanitise an unknown object into the current data shape.
 * This is also the migration path for older data: missing new fields get
 * defaults, existing content is preserved, unknown/dangerous fields are
 * stripped. Returns null only if the shape is not recognisable at all.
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
  const answerIds = new Set(answers.map((a) => a.id));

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
    likedAnswers: cleanIdArray(raw.likedAnswers).filter((id) =>
      answerIds.has(id),
    ),
    bookmarks: cleanIdArray(raw.bookmarks).filter((id) => questionIds.has(id)),
    reports: Array.isArray(raw.reports)
      ? raw.reports.map(cleanReport).filter(Boolean)
      : [],
    recentlyViewed: cleanIdArray(raw.recentlyViewed)
      .filter((id) => questionIds.has(id))
      .slice(0, 10),
    follows: cleanFollows(raw.follows),
    notifications: cleanNotifications(raw.notifications),
    drafts: cleanDrafts(raw.drafts, questionIds),
    badges: cleanBadges(raw.badges),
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

/**
 * Load data; seed sample questions on first visit. If stored data is
 * corrupt/unrecognisable, the raw value is backed up under a separate key
 * BEFORE falling back to seed data — user content is never silently
 * destroyed. Returns { data, recoveredFromCorruption } via loadDataWithStatus;
 * loadData() keeps the simple signature.
 */
export function loadDataWithStatus() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const data = seededData();
      saveData(data);
      return { data, recoveredFromCorruption: false, firstVisit: true };
    }
    const parsed = sanitizeData(JSON.parse(raw));
    if (!parsed) throw new Error('Stored data has an unexpected shape.');
    const merged = mergeSeedData(parsed);
    if (merged !== parsed || parsed.version !== DATA_VERSION) saveData(merged);
    return { data: merged, recoveredFromCorruption: false, firstVisit: false };
  } catch (err) {
    console.warn('Could not load saved data:', err);
    if (raw) {
      try {
        window.localStorage.setItem(
          `quoralite-data-backup-${new Date().toISOString()}`,
          raw,
        );
      } catch {
        /* backup is best-effort; still fall back so the app opens */
      }
    }
    const data = seededData();
    try {
      saveData(data);
    } catch {
      /* storage unavailable (private mode etc.) — app still works in memory */
    }
    return { data, recoveredFromCorruption: Boolean(raw), firstVisit: false };
  }
}

export function loadData() {
  return loadDataWithStatus().data;
}

/**
 * Persist data. Returns true on success, false if storage is full/blocked.
 * A failed save never modifies or clears the previously stored value
 * (setItem is atomic), so existing data survives quota errors.
 */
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
  if (typeof text !== 'string' || text.length > 20 * 1024 * 1024) {
    throw new Error('That file is too large to be a QuoraLite backup.');
  }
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
  // An old backup (pre-200-questions) gains the seed content too.
  return mergeSeedData(clean);
}

export function resetData() {
  const data = seededData();
  saveData(data);
  return data;
}
