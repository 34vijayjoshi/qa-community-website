import { Heart, MessageCircle, Bookmark, Link2, Flag } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { excerpt, timeAgo } from '../lib/utils.js';

export default function QuestionCard({
  question,
  answerCount,
  liked,
  bookmarked,
  isOwn,
  profile,
  onToggleLike,
  onToggleBookmark,
  onCopyLink,
  onReport,
  onSelectCategory,
}) {
  const authorAvatar = isOwn ? profile.avatar : '';
  return (
    <article className="card animate-fade-up p-4 transition hover:shadow-md sm:p-5">
      <div className="flex items-center gap-2 text-sm">
        <Avatar name={question.authorName} src={authorAvatar} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-stone-800 dark:text-stone-100">
            {question.authorName}
            {isOwn && <span className="ml-2 chip !bg-brand-50 !text-brand-600 dark:!bg-brand-500/10">You</span>}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {timeAgo(question.createdAt)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectCategory(question.category)}
          className="chip ml-auto shrink-0 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10"
          title={`See more in ${question.category}`}
        >
          {question.category}
        </button>
      </div>

      <h2 className="mt-3 font-serif text-lg font-bold leading-snug text-stone-900 dark:text-white sm:text-xl">
        <a href={`#/question/${question.id}`} className="transition hover:text-brand-600 dark:hover:text-brand-100">
          {question.title}
        </a>
      </h2>

      {question.description && (
        <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          {excerpt(question.description)}
        </p>
      )}

      {question.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {question.tags.map((tag) => (
            <span key={tag} className="chip">#{tag}</span>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
        <button
          type="button"
          onClick={() => onToggleLike(question.id)}
          aria-pressed={liked}
          aria-label={liked ? 'Unlike this question' : 'Like this question'}
          className={`btn-ghost ${liked ? '!text-brand-600 dark:!text-brand-100' : ''}`}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
          {question.likes}
        </button>
        <a href={`#/question/${question.id}`} className="btn-ghost">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {answerCount} {answerCount === 1 ? 'answer' : 'answers'}
        </a>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleBookmark(question.id)}
            aria-pressed={bookmarked}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
            title={bookmarked ? 'Remove bookmark' : 'Bookmark'}
            className={`btn-ghost !px-2 ${bookmarked ? '!text-brand-600 dark:!text-brand-100' : ''}`}
          >
            <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onCopyLink(question.id)}
            aria-label="Copy link to this question"
            title="Copy link"
            className="btn-ghost !px-2"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onReport({ type: 'question', id: question.id })}
            aria-label="Report this question"
            title="Report"
            className="btn-ghost !px-2"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
