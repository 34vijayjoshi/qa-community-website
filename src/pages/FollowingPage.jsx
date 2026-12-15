import { useMemo, useState } from 'react';
import { Users, X } from 'lucide-react';
import QuestionCard from '../components/QuestionCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { filterQuestions, answerCountsByQuestion } from '../lib/search.js';
import { authorReputation } from '../lib/reputation.js';

const PAGE_SIZE = 10;

export default function FollowingPage({ data, actions }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const answerCounts = useMemo(
    () => answerCountsByQuestion(data.answers),
    [data.answers],
  );
  const feed = useMemo(
    () => filterQuestions(data, { followedOnly: true, sort: 'newest' }),
    [data],
  );
  const { categories, tags, authors } = data.follows;
  const followingAnything = categories.length + tags.length + authors.length > 0;
  const followedAuthorIds = new Set(authors.map((a) => a.id));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
        Following
      </h1>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
        Questions from topics, tags and contributors you follow in this
        browser. Follows never leave this device.
      </p>

      {followingAnything && (
        <div className="card animate-fade-up mt-4 p-4">
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            You follow {categories.length} topics · {tags.length} tags · {authors.length} contributors
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((c) => (
              <span key={c} className="chip !px-3 !py-1.5 !text-sm">
                {c}
                <button
                  type="button"
                  aria-label={`Unfollow ${c}`}
                  className="ml-1 rounded-full hover:text-brand-600"
                  onClick={() => actions.toggleFollowCategory(c)}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
            {tags.map((t) => (
              <span key={t} className="chip !px-3 !py-1.5 !text-sm">
                #{t}
                <button
                  type="button"
                  aria-label={`Unfollow tag ${t}`}
                  className="ml-1 rounded-full hover:text-brand-600"
                  onClick={() => actions.toggleFollowTag(t)}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
            {authors.map((a) => (
              <span key={a.id} className="chip !px-3 !py-1.5 !text-sm">
                {a.name}
                <button
                  type="button"
                  aria-label={`Unfollow ${a.name}`}
                  className="ml-1 rounded-full hover:text-brand-600"
                  onClick={() => actions.toggleFollowAuthor(a.id, a.name)}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5">
        {!followingAnything ? (
          <EmptyState
            icon={Users}
            title="You are not following anything yet"
            message="Follow a topic, tag or contributor and their questions will collect here in your personal feed."
            action={<a href="#/categories" className="btn-primary">Browse topics</a>}
          />
        ) : feed.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nothing here yet"
            message="No questions match what you follow right now. Try following more topics or contributors."
            action={<a href="#/categories" className="btn-primary">Browse topics</a>}
          />
        ) : (
          <>
            <p className="mb-3 text-sm text-stone-600 dark:text-stone-300" role="status">
              {feed.length} question{feed.length === 1 ? '' : 's'} from what you follow
            </p>
            <div className="flex flex-col gap-4">
              {feed.slice(0, visible).map((question) => (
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
                  onSelectCategory={actions.selectCategoryAndGoHome}
                  onSelectTag={actions.selectTagAndGoHome}
                  {...actions}
                />
              ))}
            </div>
            {visible < feed.length && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  className="btn-outline px-5 py-2"
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                >
                  Load more ({feed.length - visible} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
