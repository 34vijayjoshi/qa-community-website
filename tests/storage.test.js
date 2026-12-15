import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeData, mergeSeedData, parseImportedData, seededData, DATA_VERSION,
} from '../src/lib/storage.js';

const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

/** Simulated current-live (v1 data, seedVersion 2) visitor state. */
function liveV1State() {
  const seeded = seededData();
  return {
    version: 1,
    seedVersion: 2,
    profile: { name: 'Rakesh', bio: 'Learning data analysis', avatar: '' },
    questions: [
      ...seeded.questions.filter((q) => q.id !== 'q-seed-8'), // user deleted a sample
      {
        id: 'q-mine', title: 'My own question about Excel?',
        description: 'Plain text details', category: 'Education',
        tags: ['excel'], authorId: 'local-profile', authorName: 'Rakesh',
        createdAt: '2026-12-14T00:00:00.000Z', likes: 3,
      },
    ],
    answers: [
      ...seeded.answers,
      {
        id: 'a-mine', questionId: 'q-mine', body: 'My own answer',
        authorId: 'local-profile', authorName: 'Rakesh',
        createdAt: '2026-12-14T01:00:00.000Z', likes: 2,
      },
    ],
    likedQuestions: ['q-seed-1', 'q-mine'],
    likedAnswers: ['a-seed-1'],
    bookmarks: ['q-web-052', 'q-mine'],
    reports: [{ id: 'r1', targetType: 'question', targetId: 'q-seed-2', reason: 'Spam', createdAt: '2026-12-14T02:00:00.000Z' }],
    recentlyViewed: ['q-web-052'],
    theme: 'dark',
  };
}

test('migration from live v1 state preserves everything and adds defaults', () => {
  const migrated = mergeSeedData(sanitizeData(liveV1State()));
  assert.equal(migrated.version, DATA_VERSION);
  assert.equal(migrated.seedVersion, 2);
  assert.equal(migrated.profile.name, 'Rakesh');
  assert.equal(migrated.theme, 'dark');
  assert.ok(migrated.questions.some((q) => q.id === 'q-mine'));
  assert.ok(migrated.answers.some((a) => a.id === 'a-mine'));
  assert.deepEqual(migrated.bookmarks, ['q-web-052', 'q-mine']);
  assert.deepEqual(migrated.likedQuestions, ['q-seed-1', 'q-mine']);
  assert.equal(migrated.reports.length, 1);
  assert.deepEqual(migrated.recentlyViewed, ['q-web-052']);
  // Deleted seed sample must NOT resurrect.
  assert.ok(!migrated.questions.some((q) => q.id === 'q-seed-8'));
  // 207 seed (208-1 deleted) + 1 own.
  assert.equal(migrated.questions.length, 208);
  // New fields defaulted.
  assert.deepEqual(migrated.follows, { categories: [], tags: [], authors: [] });
  assert.deepEqual(migrated.notifications, []);
  assert.deepEqual(migrated.drafts, { question: null, answers: {} });
  assert.deepEqual(migrated.badges, {});
  // Posts gain format/images.
  const mine = migrated.questions.find((q) => q.id === 'q-mine');
  assert.equal(mine.format, 'text');
  assert.deepEqual(mine.images, []);
});

test('seed merge is idempotent and pre-v2 data gains the 200 once', () => {
  const old = liveV1State();
  delete old.seedVersion;
  old.questions = old.questions.filter((q) => !q.id.startsWith('q-web-'));
  old.answers = old.answers.filter((a) => !a.id.startsWith('a-web-'));
  old.bookmarks = ['q-mine'];
  old.recentlyViewed = [];
  const once = mergeSeedData(sanitizeData(old));
  assert.equal(once.questions.filter((q) => q.id.startsWith('q-web-')).length, 200);
  const twice = mergeSeedData(once);
  assert.equal(twice, once); // no-op, same reference
  assert.equal(twice.questions.length, once.questions.length);
});

test('sanitize strips dangerous rich text and invalid images on load/import', () => {
  const data = sanitizeData({
    questions: [{
      id: 'q1', title: 'A valid question title?',
      description: '<p onclick="x()">hi</p><script>alert(1)</script>',
      format: 'html', category: 'Programming', tags: ['js'],
      authorId: 'local-profile', authorName: 'Me',
      images: [
        { id: 'i1', src: IMG, alt: 'ok' },
        { id: 'i2', src: 'javascript:alert(1)', alt: 'bad' },
        { id: 'i3', src: 'data:text/html;base64,PHNjcmlwdD4=', alt: 'bad' },
      ],
      createdAt: '2026-12-14T00:00:00.000Z', likes: 0,
    }],
    answers: [],
    profile: { name: 'Me', bio: '', avatar: 'javascript:alert(1)' },
  });
  assert.equal(data.questions[0].description, '<p>hi</p>');
  assert.equal(data.questions[0].images.length, 1);
  assert.equal(data.profile.avatar, '');
});

test('export/import round-trip preserves rich text, images, follows, drafts, badges, notifications', () => {
  const original = mergeSeedData(sanitizeData({
    ...liveV1State(),
    questions: [
      ...liveV1State().questions,
      {
        id: 'q-rich', title: 'Rich text question title?',
        description: '<p>Hello <strong>bold</strong></p><ul><li>one</li></ul>',
        format: 'html', category: 'Programming', tags: ['react'],
        authorId: 'local-profile', authorName: 'Rakesh',
        images: [{ id: 'img1', src: IMG, alt: 'screenshot' }],
        createdAt: '2026-12-15T00:00:00.000Z', likes: 1,
      },
    ],
    follows: {
      categories: ['Programming', 'Not A Category'],
      tags: ['javascript'],
      authors: [{ id: 'seed-ananya', name: 'Ananya Sharma' }, { id: 'seed-ananya', name: 'Dupe' }],
    },
    notifications: [{
      id: 'n1', type: 'badge', title: 'Badge earned', message: 'First Question',
      link: '#/profile', read: false, createdAt: '2026-12-15T00:00:00.000Z',
    }, {
      id: 'n2', type: 'x', title: 'Bad link', message: '', link: 'https://evil.example',
      read: true, createdAt: '2026-12-15T00:00:00.000Z',
    }],
    drafts: {
      question: {
        title: 'Draft title here', description: '<p>draft</p>', format: 'html',
        category: 'Science', tagsInput: 'physics', images: [],
        updatedAt: '2026-12-15T00:00:00.000Z',
      },
      answers: {
        'q-mine': { body: '<p>draft answer</p>', format: 'html', images: [], updatedAt: '2026-12-15T00:00:00.000Z' },
        'q-gone': { body: 'orphan', format: 'text', images: [], updatedAt: '2026-12-15T00:00:00.000Z' },
      },
    },
    badges: { 'first-question': '2026-12-15T00:00:00.000Z' },
  }));

  const roundTripped = parseImportedData(JSON.stringify(original));
  const rich = roundTripped.questions.find((q) => q.id === 'q-rich');
  assert.equal(rich.format, 'html');
  assert.equal(rich.description, '<p>Hello <strong>bold</strong></p><ul><li>one</li></ul>');
  assert.equal(rich.images.length, 1);
  assert.equal(rich.images[0].alt, 'screenshot');
  assert.deepEqual(roundTripped.follows.categories, ['Programming']);
  assert.deepEqual(roundTripped.follows.tags, ['javascript']);
  assert.equal(roundTripped.follows.authors.length, 1);
  assert.equal(roundTripped.notifications.length, 2);
  assert.equal(roundTripped.notifications[1].link, ''); // external link stripped
  assert.equal(roundTripped.drafts.question.title, 'Draft title here');
  assert.ok(roundTripped.drafts.answers['q-mine']);
  assert.ok(!roundTripped.drafts.answers['q-gone']); // orphan draft dropped
  assert.ok(roundTripped.badges['first-question']);
  assert.equal(roundTripped.questions.length, original.questions.length);
});

test('import rejects invalid JSON and wrong shapes with friendly errors', () => {
  assert.throws(() => parseImportedData('not json'), /not valid JSON/);
  assert.throws(() => parseImportedData('{"hello":1}'), /does not look like QuoraLite data/);
  assert.equal(sanitizeData(null), null);
  assert.equal(sanitizeData({ questions: 'x', answers: [] }), null);
});

test('seeded data has 208 questions with format/images', () => {
  const data = seededData();
  assert.equal(data.questions.length, 208);
  assert.equal(data.answers.length, 208);
  assert.ok(data.questions.every((q) => q.format === 'text' && Array.isArray(q.images)));
  assert.ok(data.answers.every((a) => a.format === 'text' && Array.isArray(a.images)));
});
