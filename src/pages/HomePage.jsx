import { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp, History, SearchX, MessageCircleQuestion, Plus, X,
  SlidersHorizontal, Users, Award, Sparkles,
} from 'lucide-react';
import QuestionCard from '../components/QuestionCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FollowButton from '../components/FollowButton.jsx';
import Avatar from '../components/Avatar.jsx';
import { CATEGORIES, LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { filterQuestions, answerCountsByQuestion, SORTS, listAuthors } from '../lib/search.js';
import { authorReputation, topContributors } from '../lib/reputation.js';

const PAGE_SIZE = 10;

const FILTER_TOGGLES = [
  { id: 'followedOnly', label: 'Following' },
  { id: 'bookmarkedOnly', label: 'Bookmarked' },
  { id: 'unansweredOnly', label: 'Unanswered' },
  { id: 'withImagesOnly', label: 'With images' },
  { id: 'mineOnly', label: 'Mine' },
];

export default function HomePage({
  data, search, category, setCategory, tag, setTag, clearSearch, actions,
}) {
  const [sort, setSort] = useState('newest');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [authorId, setAuthorId] = useState('');
  const [toggles, setToggles] = useState({});
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Searching switches the default sort to relevance for better results.
  useEffect(() => {
    if (search.trim()) setSort((s) => (s === 'newest' ? 'relevance' : s));
  }, [search]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [search, category, tag, sort, authorId, toggles]);

  const answerCounts = useMemo(
    () => answerCountsByQuestion(data.answers),
    [data.answers],
  );
  const authors = useMemo(() => listAuthors(data), [data]);
  const contributors = useMemo(() => topContributors(data, 5), [data]);

  const filtered = useMemo(
    () => filterQuestions(data, { search, category, tag, authorId, sort, ...toggles }),
    [data, search, category, tag, authorId, sort, toggles],
  );

  const trending = useMemo(
    () => [...data.questions].sort((a, b) => b.likes - a.likes).slice(0, 5),
    [data.questions],
  );
  const recentlyViewed = useMemo(
    () =>
      data.recentlyViewed
        .map((id) => data.questions.find((q) => q.id === id))
        .filter(Boolean)
        .slice(0, 5),
    [data.recentlyViewed, data.questions],
  );

  const activeFilterCount =
    Object.values(toggles).filter(Boolean).length +
    (authorId ? 1 : 0) + (tag ? 1 : 0);
  const hasActiveFilters = Boolean(search.trim() || category || activeFilterCount);

  const clearAll = () => {
    clearSearch();
    setCategory('');
    setTag('');
    setAuthorId('');
    setToggles({});
  };

  const shown = filtered.slice(0, visible);
  const followedAuthorIds = new Set(data.follows.authors.map((a) => a.id));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section aria-label="Questions feed">
        <div className="card hero-gradient animate-fade-up mb-4 overflow-hidden p-5 sm:p-7">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-brand-600 ring-1 ring-brand-100 dark:bg-white/10 dark:text-brand-200 dark:ring-brand-500/30">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            200 web development interview questions with detailed answers
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold leading-tight tracking-tight text-stone-900 dark:text-white sm:text-4xl">
            Ask, answer, learn.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600 dark:text-stone-300 sm:text-[15px]">
            A browser-local Q&amp;A community. Everything you post is stored in
            this browser&apos;s LocalStorage — no account, no server, and not a
            shared multi-user platform. Your data stays on this device.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span><strong className="text-base">{data.questions.length}</strong> questions</span>
            <span><strong className="text-base">{data.answers.length}</strong> answers</span>
            <span><strong className="text-base">{data.bookmarks.length}</strong> bookmarked</span>
            <a href="#/ask" className="btn-primary ml-auto">
              <Plus className="h-4 w-4" aria-hidden="true" /> Ask a question
            </a>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setCategory('')}
            aria-pressed={!category}
            className={`chip !px-3 !py-1.5 !text-sm transition ${
              !category ? '!bg-brand-500 !text-white' : 'hover:bg-stone-200 dark:hover:bg-stone-700'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(category === c ? '' : c)}
              aria-pressed={category === c}
              className={`chip !px-3 !py-1.5 !text-sm transition ${
                category === c ? '!bg-brand-500 !text-white' : 'hover:bg-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`btn-outline !py-1.5 ${activeFilterCount ? '!border-brand-300 !text-brand-600 dark:!text-brand-200' : ''}`}
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
          </button>
          <label className="ml-auto flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input !w-auto !py-1.5"
              aria-label="Sort questions"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        {filtersOpen && (
          <div className="card animate-fade-up mb-4 p-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="More filters">
              {FILTER_TOGGLES.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={Boolean(toggles[id])}
                  onClick={() => setToggles((t) => ({ ...t, [id]: !t[id] }))}
                  className={`chip !px-3 !py-1.5 !text-sm transition ${
                    toggles[id]
                      ? '!bg-brand-500 !text-white'
                      : 'hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-stone-600 dark:text-stone-300">
                <span className="label">Author</span>
                <select
                  value={authorId}
                  onChange={(e) => setAuthorId(e.target.value)}
                  className="input"
                  aria-label="Filter by author"
                >
                  <option value="">All authors</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.posts} posts)
                    </option>
                  ))}
                </select>
              </label>
              <div className="text-sm text-stone-600 dark:text-stone-300">
                <span className="label">Tag</span>
                {tag ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="chip !bg-brand-50 !px-3 !py-1.5 !text-sm !text-brand-600 dark:!bg-brand-500/10 dark:!text-brand-200">
                      #{tag}
                    </span>
                    <button type="button" className="btn-ghost !px-2 !py-1" onClick={() => setTag('')}>
                      <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear tag
                    </button>
                  </span>
                ) : (
                  <p className="py-1.5 text-stone-500 dark:text-stone-400">
                    Tap a #tag on any question to filter by it.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-stone-600 dark:text-stone-300" role="status">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
            {search.trim() && <> for “<strong>{search.trim()}</strong>”</>}
            {category && <> in <strong>{category}</strong></>}
            {tag && <> tagged <strong>#{tag}</strong></>}
            <button type="button" className="btn-ghost !px-2 !py-0.5 text-brand-600 dark:text-brand-200" onClick={clearAll}>
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear all
            </button>
          </p>
        )}

        {shown.length === 0 ? (
          <EmptyState
            icon={hasActiveFilters ? SearchX : MessageCircleQuestion}
            title={hasActiveFilters ? 'No questions match' : 'No questions yet'}
            message={
              hasActiveFilters
                ? 'Try a different search word, or clear the filters — or be the first to ask this question.'
                : 'Be the first to ask a question in this community.'
            }
            action={
              <span className="flex flex-wrap justify-center gap-2">
                {hasActiveFilters && (
                  <button type="button" className="btn-outline" onClick={clearAll}>
                    Clear filters
                  </button>
                )}
                <a href="#/ask" className="btn-primary">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Ask a question
                </a>
              </span>
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            {shown.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                answerCount={answerCounts[question.id] || 0}
                liked={data.likedQuestions.includes(question.id)}
                bookmarked={data.bookmarks.includes(question.id)}
                isOwn={question.authorId === LOCAL_AUTHOR_ID}
                profile={data.profile}
                authorPoints={authorReputation(data, question.authorId).points}
                followingAuthor={followedAuthorIds.has(question.authorId)}
                onToggleFollowAuthor={actions.toggleFollowAuthor}
                onSelectCategory={setCategory}
                onSelectTag={(t) => { setTag(t); setFiltersOpen(true); }}
                {...actions}
              />
            ))}
          </div>
        )}

        {visible < filtered.length && (
          <div className="mt-6 text-center">
            <button
              type="button"
              className="btn-outline px-5 py-2"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
            >
              Load more ({filtered.length - visible} remaining)
            </button>
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-4">
        <section className="card animate-fade-up p-4" aria-label="Trending questions">
          <h2 className="flex items-center gap-2 font-serif text-base font-bold text-stone-900 dark:text-white">
            <TrendingUp className="h-4 w-4 text-brand-500" aria-hidden="true" />
            Trending
          </h2>
          {trending.length === 0 ? (
            <p className="mt-2 text-sm text-stone-500">No questions yet.</p>
          ) : (
            <ol className="mt-3 flex flex-col gap-3">
              {trending.map((q, i) => (
                <li key={q.id} className="flex gap-2 text-sm">
                  <span className="font-serif font-bold text-brand-500">{i + 1}.</span>
                  <span className="min-w-0">
                    <a href={`#/question/${q.id}`} className="font-medium text-stone-800 hover:text-brand-600 dark:text-stone-100 dark:hover:text-brand-200">
                      {q.title}
                    </a>
                    <span className="block text-xs text-stone-500 dark:text-stone-400">
                      {q.likes} likes · {answerCounts[q.id] || 0} answers
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card animate-fade-up p-4" aria-label="Top contributors">
          <h2 className="flex items-center gap-2 font-serif text-base font-bold text-stone-900 dark:text-white">
            <Users className="h-4 w-4 text-brand-500" aria-hidden="true" />
            Top contributors
          </h2>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Reputation from activity stored in this browser (seed authors are sample data).
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {contributors.map((c) => (
              <li key={c.id} className="flex items-center gap-2.5 text-sm">
                <Avatar
                  name={c.name}
                  src={c.id === LOCAL_AUTHOR_ID ? data.profile.avatar : ''}
                  size="sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-stone-800 dark:text-stone-100">
                    {c.name}{c.id === LOCAL_AUTHOR_ID ? ' (You)' : ''}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                    <Award className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    {c.points} pts · {c.level.name}
                  </span>
                </span>
                {c.id !== LOCAL_AUTHOR_ID && (
                  <FollowButton
                    small
                    kind="author"
                    label={c.name}
                    following={followedAuthorIds.has(c.id)}
                    onToggle={() => actions.toggleFollowAuthor(c.id, c.name)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card animate-fade-up p-4" aria-label="Recently viewed">
          <h2 className="flex items-center gap-2 font-serif text-base font-bold text-stone-900 dark:text-white">
            <History className="h-4 w-4 text-brand-500" aria-hidden="true" />
            Recently viewed
          </h2>
          {recentlyViewed.length === 0 ? (
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              Questions you open will appear here.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2.5 text-sm">
              {recentlyViewed.map((q) => (
                <li key={q.id}>
                  <a href={`#/question/${q.id}`} className="font-medium text-stone-800 hover:text-brand-600 dark:text-stone-100 dark:hover:text-brand-200">
                    {q.title}
                  </a>
                  <span className="block text-xs text-stone-500 dark:text-stone-400">{q.category}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
