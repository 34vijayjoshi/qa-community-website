import { BookmarkX } from 'lucide-react';
import QuestionCard from '../components/QuestionCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LOCAL_AUTHOR_ID } from '../lib/constants.js';

export default function BookmarksPage({ data, actions, onSelectCategory }) {
  const bookmarked = data.bookmarks
    .map((id) => data.questions.find((q) => q.id === id))
    .filter(Boolean);

  const answerCounts = {};
  data.answers.forEach((a) => {
    answerCounts[a.questionId] = (answerCounts[a.questionId] || 0) + 1;
  });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
        Bookmarks
      </h1>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
        {bookmarked.length} saved {bookmarked.length === 1 ? 'question' : 'questions'},
        stored in this browser.
      </p>

      <div className="mt-5">
        {bookmarked.length === 0 ? (
          <EmptyState
            icon={BookmarkX}
            title="No bookmarks yet"
            message="Tap the bookmark icon on any question and it will be saved here for later."
            action={<a href="#/" className="btn-primary">Browse questions</a>}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {bookmarked.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                answerCount={answerCounts[question.id] || 0}
                liked={data.likedQuestions.includes(question.id)}
                bookmarked
                isOwn={question.authorId === LOCAL_AUTHOR_ID}
                profile={data.profile}
                onSelectCategory={onSelectCategory}
                {...actions}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
