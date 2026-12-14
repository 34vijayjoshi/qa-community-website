import { useMemo, useState } from 'react';
import {
  Heart, Bookmark, Link2, Flag, Pencil, Trash2, ArrowLeft,
  MessageCircle, Send, SearchX,
} from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LIMITS, LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { formatDate, timeAgo } from '../lib/utils.js';

function AnswerCard({
  answer, liked, isOwn, profile, onToggleLike, onReport, onEdit, onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(answer.body);
  const [error, setError] = useState('');

  const save = () => {
    const body = draft.trim();
    if (body.length < LIMITS.answerMin) {
      setError(`Answer is too short — write at least ${LIMITS.answerMin} characters.`);
      return;
    }
    if (body.length > LIMITS.answerMax) {
      setError(`Answer must be ${LIMITS.answerMax} characters or fewer.`);
      return;
    }
    onEdit(answer.id, body);
    setEditing(false);
    setError('');
  };

  return (
    <article className="card animate-fade-up p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Avatar name={answer.authorName} src={isOwn ? profile.avatar : ''} size="sm" />
        <div>
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
            {answer.authorName}
            {isOwn && <span className="ml-2 chip !bg-brand-50 !text-brand-600 dark:!bg-brand-500/10">You</span>}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Answered {timeAgo(answer.createdAt)} · {formatDate(answer.createdAt)}
          </p>
        </div>
      </div>

      {editing ? (
        <div className="mt-3">
          <label className="label" htmlFor={`edit-answer-${answer.id}`}>Edit your answer</label>
          <textarea
            id={`edit-answer-${answer.id}`}
            className="input"
            rows={6}
            maxLength={LIMITS.answerMax + 100}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="mt-1 text-right text-xs text-stone-400">
            {draft.length}/{LIMITS.answerMax}
          </div>
          {error && <p className="field-error">{error}</p>}
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              className="btn-ghost border border-stone-300 dark:border-stone-700"
              onClick={() => {
                setDraft(answer.body);
                setEditing(false);
                setError('');
              }}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={save}>
              Save answer
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[15px] leading-relaxed text-stone-800 dark:text-stone-200">
          {answer.body}
        </div>
      )}

      {!editing && (
        <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={() => onToggleLike(answer.id)}
            aria-pressed={liked}
            aria-label={liked ? 'Unlike this answer' : 'Like this answer'}
            className={`btn-ghost ${liked ? '!text-brand-600 dark:!text-brand-100' : ''}`}
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
            {answer.likes}
          </button>
          <div className="ml-auto flex items-center gap-1">
            {isOwn && (
              <>
                <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
                  <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                </button>
                <button
                  type="button"
                  className="btn-ghost !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10"
                  onClick={() => onDelete(answer)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                </button>
              </>
            )}
            <button
              type="button"
              className="btn-ghost !px-2"
              aria-label="Report this answer"
              title="Report"
              onClick={() => onReport({ type: 'answer', id: answer.id })}
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function QuestionPage({ question, data, actions }) {
  const [sort, setSort] = useState('newest');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const answers = useMemo(() => {
    if (!question) return [];
    return data.answers
      .filter((a) => a.questionId === question.id)
      .sort((a, b) =>
        sort === 'oldest'
          ? new Date(a.createdAt) - new Date(b.createdAt)
          : new Date(b.createdAt) - new Date(a.createdAt),
      );
  }, [data.answers, question, sort]);

  if (!question) {
    return (
      <EmptyState
        icon={SearchX}
        title="Question not found"
        message="This question does not exist in this browser's storage. It may have been deleted, or the link came from another device — data here is stored locally per browser."
        action={<a href="#/" className="btn-primary">Back to home</a>}
      />
    );
  }

  const isOwn = question.authorId === LOCAL_AUTHOR_ID;
  const liked = data.likedQuestions.includes(question.id);
  const bookmarked = data.bookmarks.includes(question.id);

  const submitAnswer = (e) => {
    e.preventDefault();
    const body = draft.trim();
    if (body.length < LIMITS.answerMin) {
      setError(`Please write an answer of at least ${LIMITS.answerMin} characters.`);
      return;
    }
    if (body.length > LIMITS.answerMax) {
      setError(`Answer must be ${LIMITS.answerMax} characters or fewer.`);
      return;
    }
    actions.addAnswer(question.id, body);
    setDraft('');
    setError('');
  };

  return (
    <div className="mx-auto max-w-3xl">
      <a href="#/" className="btn-ghost mb-3 !px-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to feed
      </a>

      <article className="card animate-fade-up p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="chip transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10"
            onClick={() => actions.selectCategoryAndGoHome(question.category)}
          >
            {question.category}
          </button>
          {question.tags.map((tag) => (
            <span key={tag} className="chip">#{tag}</span>
          ))}
        </div>

        <h1 className="mt-3 font-serif text-2xl font-bold leading-tight text-stone-900 dark:text-white sm:text-3xl">
          {question.title}
        </h1>

        {question.description && (
          <div className="mt-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
            {question.description}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2">
          <Avatar
            name={question.authorName}
            src={isOwn ? data.profile.avatar : ''}
            size="sm"
          />
          <div className="text-sm">
            <p className="font-semibold text-stone-800 dark:text-stone-100">
              {question.authorName}
              {isOwn && <span className="ml-2 chip !bg-brand-50 !text-brand-600 dark:!bg-brand-500/10">You</span>}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Asked {timeAgo(question.createdAt)} · {formatDate(question.createdAt)}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={() => actions.onToggleLike(question.id)}
            aria-pressed={liked}
            className={`btn-ghost ${liked ? '!text-brand-600 dark:!text-brand-100' : ''}`}
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
            {question.likes} {question.likes === 1 ? 'like' : 'likes'}
          </button>
          <span className="btn-ghost cursor-default hover:!bg-transparent">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {answers.length} {answers.length === 1 ? 'answer' : 'answers'}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1">
            {isOwn && (
              <>
                <a href={`#/edit/${question.id}`} className="btn-ghost">
                  <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                </a>
                <button
                  type="button"
                  className="btn-ghost !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10"
                  onClick={() => actions.deleteQuestion(question)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => actions.onToggleBookmark(question.id)}
              aria-pressed={bookmarked}
              className={`btn-ghost ${bookmarked ? '!text-brand-600 dark:!text-brand-100' : ''}`}
            >
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
              {bookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            <button type="button" className="btn-ghost" onClick={() => actions.onCopyLink(question.id)}>
              <Link2 className="h-4 w-4" aria-hidden="true" /> Copy link
            </button>
            <button
              type="button"
              className="btn-ghost !px-2"
              aria-label="Report this question"
              title="Report"
              onClick={() => actions.onReport({ type: 'question', id: question.id })}
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>

      <section className="mt-6" aria-label="Answers">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
            {answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}
          </h2>
          {answers.length > 1 && (
            <label className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
              Sort
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="input !w-auto !py-1.5"
                aria-label="Sort answers"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          )}
        </div>

        {answers.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title="No answers yet"
            message="Be the first to answer this question and help someone out."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {answers.map((answer) => (
              <AnswerCard
                key={answer.id}
                answer={answer}
                liked={data.likedAnswers.includes(answer.id)}
                isOwn={answer.authorId === LOCAL_AUTHOR_ID}
                profile={data.profile}
                onToggleLike={actions.toggleAnswerLike}
                onReport={actions.onReport}
                onEdit={actions.editAnswer}
                onDelete={actions.deleteAnswer}
              />
            ))}
          </div>
        )}
      </section>

      <section className="card animate-fade-up mt-6 p-5" aria-label="Write an answer">
        <div className="flex items-center gap-2">
          <Avatar name={data.profile.name || 'You'} src={data.profile.avatar} size="sm" />
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
            {data.profile.name || 'Anonymous (this device)'}
          </p>
        </div>
        <form onSubmit={submitAnswer} noValidate className="mt-3">
          <label className="label" htmlFor="new-answer">Your answer</label>
          <textarea
            id="new-answer"
            className="input"
            rows={5}
            maxLength={LIMITS.answerMax + 100}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Share a clear, helpful answer. Plain text only — HTML is shown as text, never executed."
            aria-invalid={Boolean(error)}
          />
          <div className="mt-1 text-right text-xs text-stone-400">
            {draft.length}/{LIMITS.answerMax}
          </div>
          {error && <p className="field-error">{error}</p>}
          <div className="mt-2 flex justify-end">
            <button type="submit" className="btn-primary">
              <Send className="h-4 w-4" aria-hidden="true" /> Post answer
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
