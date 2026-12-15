import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededData, sanitizeData } from '../src/lib/storage.js';
import {
  authorReputation, earnedBadgeIds, levelFor, topContributors,
} from '../src/lib/reputation.js';
import { filterQuestions, popularTags } from '../src/lib/search.js';
import {
  makeNotification, addNotification, unreadCount, markRead, markAllRead,
} from '../src/lib/notifications.js';
import {
  setQuestionDraft, clearQuestionDraft, setAnswerDraft, getAnswerDraft,
} from '../src/lib/drafts.js';
import {
  validateQuestion, validateAnswer, validateProfile, validateLinkUrl, validateImageFile,
} from '../src/lib/validation.js';

function dataWithOwnActivity() {
  const data = seededData();
  data.profile = { name: 'Rakesh', bio: 'Learner', avatar: 'data:image/jpeg;base64,AAAA' };
  data.questions.push({
    id: 'q-mine', title: 'My question?', description: '', format: 'text', images: [],
    category: 'Programming', tags: ['js'], authorId: 'local-profile',
    authorName: 'Rakesh', createdAt: new Date().toISOString(), likes: 4,
  });
  for (let i = 0; i < 5; i += 1) {
    data.answers.push({
      id: `a-mine-${i}`, questionId: 'q-seed-1', body: `Answer ${i}`, format: 'text',
      images: [], authorId: 'local-profile', authorName: 'Rakesh',
      createdAt: new Date().toISOString(), likes: 2,
    });
  }
  data.likedQuestions = ['q-mine']; // self-like must not count
  data.bookmarks = ['q-seed-1', 'q-seed-2'];
  data.follows = {
    categories: ['Programming'], tags: ['javascript', 'react'],
    authors: [{ id: 'seed-ananya', name: 'Ananya Sharma' }],
  };
  return data;
}

test('reputation points, levels and badges from local activity', () => {
  const data = dataWithOwnActivity();
  const { stats, points, level } = authorReputation(data, 'local-profile');
  assert.equal(stats.questions, 1);
  assert.equal(stats.answers, 5);
  assert.equal(stats.likesReceived, 4 + 10 - 1); // minus self-like
  // 1*10 + 5*15 + 13*5 + profile 10 + follows (3 topics*2 + 1 author*2) + bookmarks 2
  assert.equal(points, 10 + 75 + 65 + 10 + 8 + 2);
  assert.equal(level.level, 3);
  const badges = earnedBadgeIds(stats, points);
  assert.ok(badges.includes('first-question'));
  assert.ok(badges.includes('helper-5'));
  assert.ok(badges.includes('liked-10'));
  assert.ok(badges.includes('explorer'));
  assert.ok(badges.includes('profile-pro'));
  assert.ok(badges.includes('century'));
  assert.ok(!badges.includes('helper-10'));
  assert.equal(levelFor(0).name, 'Newcomer');
  assert.equal(levelFor(5000).next, null);
});

test('seed author reputation is computed and top contributors rank', () => {
  const data = seededData();
  const guide = authorReputation(data, 'quoralite-guide');
  assert.equal(guide.stats.questions, 200);
  assert.equal(guide.stats.answers, 200);
  const top = topContributors(data, 3);
  assert.equal(top[0].id, 'quoralite-guide');
  assert.ok(top[0].points > top[1].points);
});

test('search finds by title, tag, author, answer body; relevance ranks title first', () => {
  const data = seededData();
  const closure = filterQuestions(data, { search: 'closure', sort: 'relevance' });
  assert.ok(closure.some((q) => q.id === 'q-web-052'));
  const byTag = filterQuestions(data, { tag: 'javascript' });
  assert.ok(byTag.length > 10 && byTag.every((q) => q.tags.includes('javascript')));
  const byAuthor = filterQuestions(data, { authorId: 'seed-ananya' });
  assert.equal(byAuthor.length, 1);
  // Answer-body search: "pivot tables" appears in a seed answer/description.
  const pivot = filterQuestions(data, { search: 'pivot tables' });
  assert.ok(pivot.some((q) => q.id === 'q-seed-5'));
  // Rich text search uses text content, not markup.
  const rich = sanitizeData({
    questions: [{
      id: 'qr', title: 'Rich question here?', description: '<p>About <strong>closures</strong></p>',
      format: 'html', category: 'Programming', tags: [], authorId: 'x', authorName: 'X',
      createdAt: new Date().toISOString(), likes: 0,
    }],
    answers: [],
  });
  assert.equal(filterQuestions(rich, { search: 'closures' }).length, 1);
  assert.equal(filterQuestions(rich, { search: 'strong' }).length, 0);
});

test('filters: followed, bookmarked, unanswered, with images, mine; sorts', () => {
  const data = dataWithOwnActivity();
  data.questions.push({
    id: 'q-img', title: 'Question with image?', description: '', format: 'text',
    images: [{ id: 'i', src: 'data:image/jpeg;base64,AAAA', alt: 'x' }],
    category: 'Science', tags: [], authorId: 'seed-arjun', authorName: 'Arjun Mehta',
    createdAt: new Date().toISOString(), likes: 99,
  });
  const followed = filterQuestions(data, { followedOnly: true });
  assert.ok(followed.length > 0);
  assert.ok(followed.every((q) =>
    q.category === 'Programming' ||
    q.tags.some((t) => ['javascript', 'react'].includes(t)) ||
    q.authorId === 'seed-ananya'));
  assert.equal(filterQuestions(data, { bookmarkedOnly: true }).length, 2);
  const unanswered = filterQuestions(data, { unansweredOnly: true });
  assert.ok(unanswered.some((q) => q.id === 'q-mine'));
  assert.ok(!unanswered.some((q) => q.id === 'q-seed-1'));
  assert.deepEqual(filterQuestions(data, { withImagesOnly: true }).map((q) => q.id), ['q-img']);
  assert.deepEqual(filterQuestions(data, { mineOnly: true }).map((q) => q.id), ['q-mine']);
  assert.equal(filterQuestions(data, { sort: 'liked' })[0].id, 'q-img');
  const answered = filterQuestions(data, { sort: 'answered' });
  assert.equal(answered[0].id, 'q-seed-1'); // seed answers + 5 own
  assert.ok(popularTags(data.questions)[0].count >= 30);
});

test('notifications: add, cap, unread, mark read/all', () => {
  let list = [];
  list = addNotification(list, makeNotification({ type: 'badge', title: 'Badge', message: 'm', link: '#/profile' }));
  list = addNotification(list, makeNotification({ type: 'info', title: 'Hi', message: '', link: 'https://evil.example' }));
  assert.equal(list.length, 2);
  assert.equal(list[0].link, ''); // external link rejected
  assert.equal(unreadCount(list), 2);
  list = markRead(list, list[0].id);
  assert.equal(unreadCount(list), 1);
  list = markAllRead(list);
  assert.equal(unreadCount(list), 0);
  for (let i = 0; i < 150; i += 1) {
    list = addNotification(list, makeNotification({ type: 'info', title: `n${i}`, message: '' }));
  }
  assert.equal(list.length, 100);
});

test('drafts save, restore and clear', () => {
  let drafts = { question: null, answers: {} };
  drafts = setQuestionDraft(drafts, {
    title: 'Draft title', description: '<p>body</p>', format: 'html',
    category: 'Science', tagsInput: 'physics', images: [],
  });
  assert.equal(drafts.question.title, 'Draft title');
  assert.ok(drafts.question.updatedAt);
  drafts = setQuestionDraft(drafts, { title: '', description: '', tagsInput: '', images: [] });
  assert.equal(drafts.question, null); // empty draft auto-clears
  drafts = setAnswerDraft(drafts, 'q1', { body: '<p>ans</p>', format: 'html', images: [] });
  assert.equal(getAnswerDraft(drafts, 'q1').body, '<p>ans</p>');
  drafts = setAnswerDraft(drafts, 'q1', null);
  assert.equal(getAnswerDraft(drafts, 'q1'), null);
  drafts = clearQuestionDraft(drafts);
  assert.equal(drafts.question, null);
});

test('validation helpers', () => {
  assert.equal(validateQuestion({
    title: 'short', description: '', format: 'text', category: 'Programming', tagsInput: '', images: [],
  }).valid, false);
  assert.equal(validateQuestion({
    title: 'A proper question title?', description: '<p>details</p>', format: 'html',
    category: 'Programming', tagsInput: 'js, react', images: [],
  }).valid, true);
  assert.ok(validateQuestion({
    title: 'A proper question title?', description: '', format: 'text',
    category: 'Nope', tagsInput: 'bad tag!', images: [],
  }).errors.category);
  assert.equal(validateAnswer({ body: '<p>hi</p>', format: 'html', images: [] }).valid, false);
  assert.equal(validateAnswer({ body: '<p>hello there</p>', format: 'html', images: [] }).valid, true);
  assert.equal(validateProfile({ name: '', bio: '' }).valid, false);
  assert.equal(validateProfile({ name: 'Rakesh', bio: 'hi' }).valid, true);
  assert.equal(validateLinkUrl('https://example.com'), '');
  assert.ok(validateLinkUrl('javascript:alert(1)'));
  assert.ok(validateImageFile({ type: 'application/pdf', size: 10 }));
  assert.equal(validateImageFile({ type: 'image/png', size: 1000 }), '');
});
