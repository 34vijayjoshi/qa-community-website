/**
 * Reputation, levels and achievement badges — computed honestly from
 * activity visible in THIS browser only. There is no server, so points
 * reflect local posts and the like counts stored locally (seed content
 * carries sample like counts and is labelled as such in the UI).
 */
import { LOCAL_AUTHOR_ID } from './constants.js';

export const POINTS = {
  question: 10,
  answer: 15,
  likeReceived: 5,
  profileComplete: 10,
  topicFollowed: 2,
  contributorFollowed: 2,
  bookmarkMade: 1,
};

export const LEVELS = [
  { level: 1, name: 'Newcomer', min: 0 },
  { level: 2, name: 'Curious Learner', min: 50 },
  { level: 3, name: 'Active Member', min: 150 },
  { level: 4, name: 'Helpful Contributor', min: 350 },
  { level: 5, name: 'Community Guide', min: 700 },
  { level: 6, name: 'Knowledge Champion', min: 1200 },
  { level: 7, name: 'QuoraLite Legend', min: 2000 },
];

export function levelFor(points) {
  let current = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) current = l;
  const next = LEVELS.find((l) => l.min > points) || null;
  const progress = next
    ? Math.min(1, (points - current.min) / (next.min - current.min))
    : 1;
  return { ...current, next, progress, pointsToNext: next ? next.min - points : 0 };
}

/** Activity stats for one author id, derived from the whole data set. */
export function authorStats(data, authorId) {
  const questions = data.questions.filter((q) => q.authorId === authorId);
  const answers = data.answers.filter((a) => a.authorId === authorId);
  const isLocal = authorId === LOCAL_AUTHOR_ID;
  // Likes you gave your own posts should not farm reputation.
  const selfLikedQ = isLocal
    ? questions.filter((q) => data.likedQuestions.includes(q.id)).length
    : 0;
  const selfLikedA = isLocal
    ? answers.filter((a) => data.likedAnswers.includes(a.id)).length
    : 0;
  const likesReceived = Math.max(
    0,
    questions.reduce((s, q) => s + q.likes, 0) +
      answers.reduce((s, a) => s + a.likes, 0) -
      selfLikedQ -
      selfLikedA,
  );
  const categories = new Set([
    ...questions.map((q) => q.category),
    ...answers
      .map((a) => data.questions.find((q) => q.id === a.questionId)?.category)
      .filter(Boolean),
  ]);
  return {
    authorId,
    questions: questions.length,
    answers: answers.length,
    likesReceived,
    likesGiven: isLocal
      ? data.likedQuestions.length + data.likedAnswers.length
      : 0,
    bookmarks: isLocal ? data.bookmarks.length : 0,
    topicsFollowed: isLocal
      ? (data.follows?.categories.length || 0) + (data.follows?.tags.length || 0)
      : 0,
    contributorsFollowed: isLocal ? data.follows?.authors.length || 0 : 0,
    categoriesActive: categories.size,
    profileComplete: isLocal
      ? Boolean(data.profile.name.trim() && data.profile.bio.trim())
      : false,
    hasAvatar: isLocal ? Boolean(data.profile.avatar) : false,
  };
}

export function reputationPoints(stats) {
  return (
    stats.questions * POINTS.question +
    stats.answers * POINTS.answer +
    stats.likesReceived * POINTS.likeReceived +
    (stats.profileComplete ? POINTS.profileComplete : 0) +
    stats.topicsFollowed * POINTS.topicFollowed +
    stats.contributorsFollowed * POINTS.contributorFollowed +
    stats.bookmarks * POINTS.bookmarkMade
  );
}

export function authorReputation(data, authorId) {
  const stats = authorStats(data, authorId);
  const points = reputationPoints(stats);
  return { stats, points, level: levelFor(points) };
}

/**
 * Badge catalogue. `test(stats, points)` decides earning; `hint` is shown
 * for locked badges. Only locally-knowable achievements are included.
 */
export const BADGES = [
  { id: 'first-question', icon: '❓', name: 'First Question', hint: 'Ask your first question', test: (s) => s.questions >= 1 },
  { id: 'first-answer', icon: '💬', name: 'First Answer', hint: 'Write your first answer', test: (s) => s.answers >= 1 },
  { id: 'curious-5', icon: '🔍', name: 'Curious Mind', hint: 'Ask 5 questions', test: (s) => s.questions >= 5 },
  { id: 'helper-5', icon: '🤝', name: 'Helping Hand', hint: 'Write 5 answers', test: (s) => s.answers >= 5 },
  { id: 'helper-10', icon: '🌟', name: 'Rising Helper', hint: 'Write 10 answers', test: (s) => s.answers >= 10 },
  { id: 'helper-25', icon: '🏅', name: 'Answer Machine', hint: 'Write 25 answers', test: (s) => s.answers >= 25 },
  { id: 'liked-10', icon: '❤️', name: 'Appreciated', hint: 'Receive 10 likes on your posts', test: (s) => s.likesReceived >= 10 },
  { id: 'liked-50', icon: '🔥', name: 'Crowd Favourite', hint: 'Receive 50 likes on your posts', test: (s) => s.likesReceived >= 50 },
  { id: 'explorer', icon: '🧭', name: 'Topic Explorer', hint: 'Follow 3 topics or tags', test: (s) => s.topicsFollowed >= 3 },
  { id: 'connector', icon: '👥', name: 'Connector', hint: 'Follow 3 contributors', test: (s) => s.contributorsFollowed >= 3 },
  { id: 'collector', icon: '🔖', name: 'Collector', hint: 'Bookmark 10 questions', test: (s) => s.bookmarks >= 10 },
  { id: 'all-rounder', icon: '🎯', name: 'All-Rounder', hint: 'Be active in 4 different categories', test: (s) => s.categoriesActive >= 4 },
  { id: 'profile-pro', icon: '✨', name: 'Profile Pro', hint: 'Complete your name, bio and picture', test: (s) => s.profileComplete && s.hasAvatar },
  { id: 'century', icon: '💯', name: 'Century Club', hint: 'Reach 100 reputation points', test: (s, p) => p >= 100 },
  { id: 'champion', icon: '🏆', name: 'Champion', hint: 'Reach 700 reputation points', test: (s, p) => p >= 700 },
];

/** Earned badge ids for the given stats/points. */
export function earnedBadgeIds(stats, points) {
  return BADGES.filter((b) => {
    try { return b.test(stats, points); } catch { return false; }
  }).map((b) => b.id);
}

export function badgeById(id) {
  return BADGES.find((b) => b.id === id) || null;
}

/** Top contributors by computed reputation (for sidebars/topics page). */
export function topContributors(data, limit = 6) {
  const authors = new Map();
  for (const post of [...data.questions, ...data.answers]) {
    if (!authors.has(post.authorId)) {
      authors.set(post.authorId, { id: post.authorId, name: post.authorName });
    }
  }
  return [...authors.values()]
    .map((a) => ({ ...a, ...authorReputation(data, a.id) }))
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);
}
