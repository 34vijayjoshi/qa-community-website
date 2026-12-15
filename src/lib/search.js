/**
 * Search / filter / sort logic for the question feed (pure, unit-tested).
 * Searches title, body text (rich text converted to text), answer bodies,
 * tags, author and category.
 */
import { LOCAL_AUTHOR_ID } from './constants.js';
import { postText } from './sanitize.js';

export const SORTS = [
  { id: 'relevance', label: 'Most relevant' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'liked', label: 'Most liked' },
  { id: 'answered', label: 'Most answered' },
];

export function answerCountsByQuestion(answers) {
  const counts = {};
  for (const a of answers) counts[a.questionId] = (counts[a.questionId] || 0) + 1;
  return counts;
}

function relevanceScore(question, words, answerText) {
  const title = question.title.toLowerCase();
  const body = postText(question).toLowerCase();
  const tags = question.tags.join(' ').toLowerCase();
  const author = question.authorName.toLowerCase();
  const category = question.category.toLowerCase();
  let score = 0;
  for (const word of words) {
    if (title.includes(word)) score += 10;
    if (tags.includes(word)) score += 6;
    if (category.includes(word)) score += 4;
    if (author.includes(word)) score += 4;
    if (body.includes(word)) score += 2;
    if (answerText.includes(word)) score += 1;
  }
  // Small popularity tie-breaker so equally relevant results feel alive.
  return score + Math.min(question.likes, 50) / 100;
}

/**
 * criteria: { search, category, tag, authorId, followedOnly, bookmarkedOnly,
 *             unansweredOnly, withImagesOnly, mineOnly, sort }
 */
export function filterQuestions(data, criteria = {}) {
  const {
    search = '',
    category = '',
    tag = '',
    authorId = '',
    followedOnly = false,
    bookmarkedOnly = false,
    unansweredOnly = false,
    withImagesOnly = false,
    mineOnly = false,
    sort = 'newest',
  } = criteria;

  const counts = answerCountsByQuestion(data.answers);
  const follows = data.follows || { categories: [], tags: [], authors: [] };
  const followedAuthorIds = new Set(follows.authors.map((a) => a.id));
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  // Pre-join answer text per question once (only needed when searching).
  const answerTextByQuestion = {};
  if (words.length) {
    for (const a of data.answers) {
      answerTextByQuestion[a.questionId] =
        `${answerTextByQuestion[a.questionId] || ''} ${postText(a).toLowerCase()}`;
    }
  }

  const matchesSearch = (q) => {
    if (!words.length) return true;
    const haystack = [
      q.title,
      postText(q),
      q.category,
      q.authorName,
      ...q.tags,
      answerTextByQuestion[q.id] || '',
    ]
      .join(' ')
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  };

  const isFollowed = (q) =>
    follows.categories.includes(q.category) ||
    q.tags.some((t) => follows.tags.includes(t)) ||
    followedAuthorIds.has(q.authorId);

  const list = data.questions.filter((q) => {
    if (category && q.category !== category) return false;
    if (tag && !q.tags.includes(tag)) return false;
    if (authorId && q.authorId !== authorId) return false;
    if (mineOnly && q.authorId !== LOCAL_AUTHOR_ID) return false;
    if (bookmarkedOnly && !data.bookmarks.includes(q.id)) return false;
    if (unansweredOnly && (counts[q.id] || 0) > 0) return false;
    if (withImagesOnly && !(q.images && q.images.length)) return false;
    if (followedOnly && !isFollowed(q)) return false;
    return matchesSearch(q);
  });

  const byDateDesc = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
  const sorted = [...list];
  switch (sort) {
    case 'oldest':
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      break;
    case 'liked':
      sorted.sort((a, b) => b.likes - a.likes || byDateDesc(a, b));
      break;
    case 'answered':
      sorted.sort(
        (a, b) =>
          (counts[b.id] || 0) - (counts[a.id] || 0) ||
          b.likes - a.likes ||
          byDateDesc(a, b),
      );
      break;
    case 'relevance':
      if (words.length) {
        sorted.sort(
          (a, b) =>
            relevanceScore(b, words, answerTextByQuestion[b.id] || '') -
              relevanceScore(a, words, answerTextByQuestion[a.id] || '') ||
            byDateDesc(a, b),
        );
      } else {
        sorted.sort((a, b) => b.likes - a.likes || byDateDesc(a, b));
      }
      break;
    case 'newest':
    default:
      sorted.sort(byDateDesc);
  }
  return sorted;
}

/** Popular tags across all questions: [{ tag, count }] desc. */
export function popularTags(questions, limit = 20) {
  const counts = new Map();
  for (const q of questions) {
    for (const t of q.tags) counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

/** Distinct authors across posts: [{ id, name, posts }] desc by posts. */
export function listAuthors(data) {
  const map = new Map();
  for (const post of [...data.questions, ...data.answers]) {
    const entry = map.get(post.authorId) || { id: post.authorId, name: post.authorName, posts: 0 };
    entry.posts += 1;
    entry.name = post.authorName;
    map.set(post.authorId, entry);
  }
  return [...map.values()].sort((a, b) => b.posts - a.posts || a.name.localeCompare(b.name));
}
