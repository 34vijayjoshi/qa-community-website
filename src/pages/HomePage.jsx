import { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp, History, SearchX, MessageCircleQuestion, Plus, X,
} from 'lucide-react';
import QuestionCard from '../components/QuestionCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CATEGORIES, LOCAL_AUTHOR_ID } from '../lib/constants.js';

const PAGE_SIZE = 10;

export default function HomePage({
  data, search, category, setCategory, clearSearch, actions,
}) {
  const [sort, setSort] = useState('newest');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [search, category, sort]);

  const answerCounts = useMemo(() => {
    const counts = {};
    data.answers.forEach((a) => {
      counts[a.questionId] = (counts[a.questionId] || 0) + 1;
    });
    return counts;
  }, [data.answers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = data.questions.filter((question) => {
      if (category && question.category !== category) return false;
      if (!q) return true;
      const haystack = [
        question.title,
        question.description,
        question.category,
        question.authorName,
        ...question.tags,
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((word) => haystack.includes(word));
    });
    list = [...list].sort((a, b) => {
      if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === 'popular') {
        return (
          b.likes - a.likes ||
          (answerCounts[b.id] || 0) - (answerCounts[a.id] || 0) ||
          new Date(b.createdAt) - new Date(a.createdAt)
        );
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return list;
  }, [data.questions, search, category, sort, answerCounts]);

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

  const shown = filtered.slice(0, visible);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <section aria-label="Questions feed">
        <div className="card animate-fade-up mb-4 p-4 sm:p-5">
          <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
            Ask, answer, learn.
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
            A frontend-only Q&amp;A community. Everything you post is stored in this
            browser&apos;s LocalStorage — no account, no server.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <span><strong>{data.questions.length}</strong> questions</span>
            <span><strong>{data.answers.length}</strong> answers</span>
            <span><strong>{data.bookmarks.length}</strong> bookmarked</span>
            <a href="#/ask" className="btn-primary ml-auto">
              <Plus className="h-4 w-4" aria-hidden="true" /> Ask a question
            </a>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('')}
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
              className={`chip !px-3 !py-1.5 !text-sm transition ${
                category === c ? '!bg-brand-500 !text-white' : 'hover:bg-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              {c}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input !w-auto !py-1.5"
              aria-label="Sort questions"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="popular">Most popular</option>
            </select>
          </label>
        </div>

        {(search.trim() || category) && (
          <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
            {search.trim() && <> for “<strong>{search.trim()}</strong>”</>}
            {category && <> in <strong>{category}</strong></>}
            <button
              type="button"
              className="btn-ghost !px-2 !py-0.5 text-brand-600"
              onClick={() => {
                clearSearch();
                setCategory('');
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear
            </button>
          </p>
        )}

        {shown.length === 0 ? (
          <EmptyState
            icon={search.trim() || category ? SearchX : MessageCircleQuestion}
            title={search.trim() || category ? 'No questions found' : 'No questions yet'}
            message={
              search.trim() || category
                ? 'Try a different search word or category — or be the first to ask this question.'
                : 'Be the first to ask a question in this community.'
            }
            action={
              <a href="#/ask" className="btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" /> Ask a question
              </a>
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
                onSelectCategory={setCategory}
                {...actions}
              />
            ))}
          </div>
        )}

        {visible < filtered.length && (
          <div className="mt-6 text-center">
            <button
              type="button"
              className="btn-ghost border border-stone-300 bg-white px-5 py-2 dark:border-stone-700 dark:bg-stone-900"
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
                  <span>
                    <a href={`#/question/${q.id}`} className="font-medium text-stone-800 hover:text-brand-600 dark:text-stone-100">
                      {q.title}
                    </a>
                    <span className="block text-xs text-stone-500">
                      {q.likes} likes · {answerCounts[q.id] || 0} answers
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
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
                  <a href={`#/question/${q.id}`} className="font-medium text-stone-800 hover:text-brand-600 dark:text-stone-100">
                    {q.title}
                  </a>
                  <span className="block text-xs text-stone-500">{q.category}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
