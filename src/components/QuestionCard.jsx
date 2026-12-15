import { Heart, MessageCircle, Bookmark, Link2, Flag, Award, ImageIcon } from 'lucide-react';
import Avatar from './Avatar.jsx';
import FollowButton from './FollowButton.jsx';
import { excerpt, timeAgo } from '../lib/utils.js';
import { postText } from '../lib/sanitize.js';

export default function QuestionCard({
  question,
  answerCount,
  liked,
  bookmarked,
  isOwn,
  profile,
  authorPoints,
  followingAuthor,
  onToggleFollowAuthor,
  onToggleLike,
  onToggleBookmark,
  onCopyLink,
  onReport,
  onSelectCategory,
  onSelectTag,
}) {
  const authorAvatar = isOwn ? profile.avatar : '';
  const bodyExcerpt = excerpt(postText(question));
  const firstImage = question.images?.[0];

  return (
    <article className="card animate-fade-up overflow-hidden transition hover:shadow-lift">
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-2.5 text-sm">
          <Avatar name={question.authorName} src={authorAvatar} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="truncate font-semibold text-stone-800 dark:text-stone-100">
                {question.authorName}
              </span>
              {isOwn && (
                <span className="chip !bg-brand-50 !text-brand-600 dark:!bg-brand-500/10 dark:!text-brand-200">You</span>
              )}
              {typeof authorPoints === 'number' && (
                <span
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-600 dark:text-amber-400"
                  title="Reputation points computed from activity in this browser"
                >
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  {authorPoints}
                </span>
              )}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {timeAgo(question.createdAt)}
            </p>
          </div>
          {!isOwn && onToggleFollowAuthor && (
            <FollowButton
              small
              kind="author"
              label={question.authorName}
              following={Boolean(followingAuthor)}
              onToggle={() => onToggleFollowAuthor(question.authorId, question.authorName)}
            />
          )}
          <button
            type="button"
            onClick={() => onSelectCategory(question.category)}
            className="chip shrink-0 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
            title={`See more in ${question.category}`}
          >
            {question.category}
          </button>
        </div>

        <div className={firstImage ? 'mt-3 flex gap-4' : 'mt-3'}>
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-lg font-bold leading-snug text-stone-900 dark:text-white sm:text-xl">
              <a href={`#/question/${question.id}`} className="transition hover:text-brand-600 dark:hover:text-brand-200">
                {question.title}
              </a>
            </h2>
            {bodyExcerpt && (
              <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {bodyExcerpt}
              </p>
            )}
          </div>
          {firstImage && (
            <a href={`#/question/${question.id}`} className="relative hidden shrink-0 sm:block" aria-label={`Open question: ${question.title}`}>
              <img
                src={firstImage.src}
                alt={firstImage.alt || ''}
                loading="lazy"
                className="h-24 w-32 rounded-xl object-cover"
              />
              {question.images.length > 1 && (
                <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                  <ImageIcon className="h-3 w-3" aria-hidden="true" />
                  {question.images.length}
                </span>
              )}
            </a>
          )}
        </div>
        {firstImage && (
          <a href={`#/question/${question.id}`} className="mt-3 block sm:hidden" aria-label={`Open question: ${question.title}`}>
            <img
              src={firstImage.src}
              alt={firstImage.alt || ''}
              loading="lazy"
              className="h-40 w-full rounded-xl object-cover"
            />
          </a>
        )}

        {question.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {question.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag?.(tag)}
                className="chip transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
                title={`Filter by #${tag}`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={() => onToggleLike(question.id)}
            aria-pressed={liked}
            aria-label={liked ? 'Unlike this question' : 'Like this question'}
            className={`btn-ghost ${liked ? '!text-brand-600 dark:!text-brand-200' : ''}`}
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
              className={`btn-ghost !px-2 ${bookmarked ? '!text-brand-600 dark:!text-brand-200' : ''}`}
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
      </div>
    </article>
  );
}
