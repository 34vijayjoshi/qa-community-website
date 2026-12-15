import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart, Bookmark, Link2, Flag, Pencil, Trash2, ArrowLeft,
  MessageCircle, Send, SearchX, Award, Eye, PencilLine, Save,
} from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FollowButton from '../components/FollowButton.jsx';
import RichEditor from '../components/RichEditor.jsx';
import RichText, { PostImages } from '../components/RichText.jsx';
import ImageAttachments from '../components/ImageAttachments.jsx';
import { LIMITS, LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { formatDate, timeAgo } from '../lib/utils.js';
import { validateAnswer } from '../lib/validation.js';
import { sanitizeHtml } from '../lib/sanitize.js';
import { authorReputation } from '../lib/reputation.js';
import { getAnswerDraft } from '../lib/drafts.js';

function AuthorLine({ authorId, authorName, isOwn, profile, data, actions, subtitle }) {
  const rep = authorReputation(data, authorId);
  const following = data.follows.authors.some((a) => a.id === authorId);
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Avatar name={authorName} src={isOwn ? profile.avatar : ''} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <span className="font-semibold text-stone-800 dark:text-stone-100">{authorName}</span>
          {isOwn && (
            <span className="chip !bg-brand-50 !text-brand-600 dark:!bg-brand-500/10 dark:!text-brand-200">You</span>
          )}
          <span
            className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-600 dark:text-amber-400"
            title={`${rep.level.name} · reputation from activity in this browser${isOwn ? '' : ' (sample/local data)'}`}
          >
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {rep.points} pts · {rep.level.name}
          </span>
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>
      </div>
      {!isOwn && (
        <FollowButton
          small
          kind="author"
          label={authorName}
          following={following}
          onToggle={() => actions.toggleFollowAuthor(authorId, authorName)}
        />
      )}
    </div>
  );
}

function AnswerCard({ answer, liked, isOwn, profile, data, actions, toast }) {
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState('write');
  const [body, setBody] = useState(answer.body);
  const [format, setFormat] = useState(answer.format || 'text');
  const [images, setImages] = useState(answer.images || []);
  const [errors, setErrors] = useState({});

  const startEdit = () => {
    setBody(answer.body);
    setFormat(answer.format || 'text');
    setImages(answer.images || []);
    setErrors({});
    setTab('write');
    setEditing(true);
  };

  const save = () => {
    const { errors: next, valid } = validateAnswer({ body, format, images });
    setErrors(next);
    if (!valid) { setTab('write'); return; }
    actions.editAnswer(answer.id, {
      body: format === 'html' ? sanitizeHtml(body) : body.trim(),
      format,
      images,
    });
    setEditing(false);
  };

  return (
    <article className="card animate-fade-up p-4 sm:p-5">
      <AuthorLine
        authorId={answer.authorId}
        authorName={answer.authorName}
        isOwn={isOwn}
        profile={profile}
        data={data}
        actions={actions}
        subtitle={`Answered ${timeAgo(answer.createdAt)} · ${formatDate(answer.createdAt)}`}
      />

      {editing ? (
        <div className="mt-3">
          <div className="mb-3 flex gap-1 rounded-full bg-stone-100 p-1 dark:bg-stone-800" role="tablist" aria-label="Write or preview">
            {[
              { id: 'write', label: 'Write', icon: PencilLine },
              { id: 'preview', label: 'Preview', icon: Eye },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                  tab === id
                    ? 'bg-white text-stone-900 shadow-sm dark:bg-ink-900 dark:text-white'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          {tab === 'preview' ? (
            <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800">
              <RichText body={body} format={format} />
              <PostImages images={images} />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <RichEditor
                id={`edit-answer-${answer.id}`}
                label="Edit your answer"
                value={body}
                format={format}
                onChange={(html, fmt) => { setBody(html); setFormat(fmt); }}
                placeholder="Share a clear, helpful answer…"
                maxChars={LIMITS.answerMax}
                error={errors.body}
              />
              <ImageAttachments images={images} onChange={setImages} error={errors.images} toast={toast} />
            </div>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={save}>
              Save answer
            </button>
          </div>
        </div>
      ) : (
        <>
          <RichText body={answer.body} format={answer.format} className="mt-3" />
          <PostImages images={answer.images} />
        </>
      )}

      {!editing && (
        <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={() => actions.toggleAnswerLike(answer.id)}
            aria-pressed={liked}
            aria-label={liked ? 'Unlike this answer' : 'Like this answer'}
            className={`btn-ghost ${liked ? '!text-brand-600 dark:!text-brand-200' : ''}`}
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
            {answer.likes}
          </button>
          <div className="ml-auto flex items-center gap-1">
            {isOwn && (
              <>
                <button type="button" className="btn-ghost" onClick={startEdit}>
                  <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                </button>
                <button
                  type="button"
                  className="btn-ghost !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10"
                  onClick={() => actions.deleteAnswer(answer)}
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
              onClick={() => actions.onReport({ type: 'answer', id: answer.id })}
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function QuestionPage({ question, data, actions, toast }) {
  const [sort, setSort] = useState('liked');
  const draft = question ? getAnswerDraft(data.drafts, question.id) : null;
  const [body, setBody] = useState(draft?.body || '');
  const [format, setFormat] = useState(draft?.format || 'html');
  const [images, setImages] = useState(draft?.images || []);
  const [errors, setErrors] = useState({});
  const [tab, setTab] = useState('write');
  const [draftSavedAt, setDraftSavedAt] = useState(draft?.updatedAt || null);
  const restoredRef = useRef(Boolean(draft));
  const firstRender = useRef(true);

  // Reset the composer when navigating to a different question.
  const questionId = question?.id;
  useEffect(() => {
    const d = questionId ? getAnswerDraft(data.drafts, questionId) : null;
    setBody(d?.body || '');
    setFormat(d?.format || 'html');
    setImages(d?.images || []);
    setDraftSavedAt(d?.updatedAt || null);
    restoredRef.current = Boolean(d);
    firstRender.current = true;
    setTab('write');
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId]);

  // Autosave the answer draft for this question.
  useEffect(() => {
    if (!questionId) return undefined;
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => {
      actions.saveAnswerDraft(questionId, { body, format, images });
      setDraftSavedAt(new Date().toISOString());
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, format, images, questionId]);

  const answers = useMemo(() => {
    if (!question) return [];
    return data.answers
      .filter((a) => a.questionId === question.id)
      .sort((a, b) => {
        if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
        if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
        return b.likes - a.likes || new Date(a.createdAt) - new Date(b.createdAt);
      });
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
  const followingCategory = data.follows.categories.includes(question.category);

  const submitAnswer = (e) => {
    e.preventDefault();
    const { errors: next, valid } = validateAnswer({ body, format, images });
    setErrors(next);
    if (!valid) {
      setTab('write');
      toast('Please fix the highlighted fields.', 'error');
      return;
    }
    actions.addAnswer(question.id, {
      body: format === 'html' ? sanitizeHtml(body) : body.trim(),
      format,
      images,
    });
    setBody('');
    setFormat('html');
    setImages([]);
    setErrors({});
    setDraftSavedAt(null);
    restoredRef.current = false;
  };

  const discardDraft = () => {
    actions.discardAnswerDraft(question.id);
    setBody('');
    setFormat('html');
    setImages([]);
    setDraftSavedAt(null);
    restoredRef.current = false;
    toast('Answer draft discarded.', 'info');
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
            className="chip transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
            onClick={() => actions.selectCategoryAndGoHome(question.category)}
          >
            {question.category}
          </button>
          <FollowButton
            small
            label={question.category}
            following={followingCategory}
            onToggle={() => actions.toggleFollowCategory(question.category)}
          />
          {question.tags.map((tag) => {
            const followingTag = data.follows.tags.includes(tag);
            return (
              <span key={tag} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  className="chip transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
                  onClick={() => actions.selectTagAndGoHome(tag)}
                  title={`Filter by #${tag}`}
                >
                  #{tag}
                </button>
                <button
                  type="button"
                  aria-pressed={followingTag}
                  aria-label={followingTag ? `Unfollow tag ${tag}` : `Follow tag ${tag}`}
                  title={followingTag ? `Following #${tag}` : `Follow #${tag}`}
                  onClick={() => actions.toggleFollowTag(tag)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                    followingTag
                      ? 'bg-brand-50 text-brand-600 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200'
                      : 'bg-stone-100 text-stone-500 hover:bg-brand-50 hover:text-brand-600 dark:bg-stone-800 dark:text-stone-400'
                  }`}
                >
                  {followingTag ? 'Following' : '+ Follow'}
                </button>
              </span>
            );
          })}
        </div>

        <h1 className="mt-3 font-serif text-2xl font-bold leading-tight text-stone-900 dark:text-white sm:text-3xl">
          {question.title}
        </h1>

        <RichText body={question.description} format={question.format} className="mt-3" />
        <PostImages images={question.images} />

        <div className="mt-5">
          <AuthorLine
            authorId={question.authorId}
            authorName={question.authorName}
            isOwn={isOwn}
            profile={data.profile}
            data={data}
            actions={actions}
            subtitle={`Asked ${timeAgo(question.createdAt)} · ${formatDate(question.createdAt)}`}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1 border-t border-stone-100 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={() => actions.onToggleLike(question.id)}
            aria-pressed={liked}
            className={`btn-ghost ${liked ? '!text-brand-600 dark:!text-brand-200' : ''}`}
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
              className={`btn-ghost ${bookmarked ? '!text-brand-600 dark:!text-brand-200' : ''}`}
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
                <option value="liked">Most liked</option>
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
                data={data}
                actions={actions}
                toast={toast}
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

        {(restoredRef.current || draftSavedAt) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:bg-sky-500/10 dark:text-sky-200" role="status">
            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">
              {restoredRef.current
                ? 'Answer draft restored. It autosaves as you type.'
                : `Answer draft autosaved ${draftSavedAt ? timeAgo(draftSavedAt) : ''} in this browser.`}
            </span>
            <button type="button" className="btn-ghost !px-2 !py-1 !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10" onClick={discardDraft}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Discard draft
            </button>
          </div>
        )}

        <div className="mt-4 flex gap-1 rounded-full bg-stone-100 p-1 dark:bg-stone-800" role="tablist" aria-label="Write or preview">
          {[
            { id: 'write', label: 'Write', icon: PencilLine },
            { id: 'preview', label: 'Preview', icon: Eye },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                tab === id
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-ink-900 dark:text-white'
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {tab === 'preview' ? (
          <div className="mt-4" role="tabpanel" aria-label="Answer preview">
            <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-800">
              <RichText body={body} format={format} />
              <PostImages images={images} />
              {!body && images.length === 0 && (
                <p className="text-sm text-stone-500">Nothing to preview yet — write your answer first.</p>
              )}
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setTab('write')}>
                Back to writing
              </button>
              <button type="button" className="btn-primary" onClick={submitAnswer}>
                <Send className="h-4 w-4" aria-hidden="true" /> Post answer
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitAnswer} noValidate className="mt-4 flex flex-col gap-4">
            <RichEditor
              id="new-answer"
              label="Your answer"
              value={body}
              format={format}
              onChange={(html, fmt) => { setBody(html); setFormat(fmt); }}
              placeholder="Share a clear, helpful answer…"
              maxChars={LIMITS.answerMax}
              error={errors.body}
            />
            <ImageAttachments images={images} onChange={setImages} error={errors.images} toast={toast} />
            <div className="flex justify-end">
              <button type="submit" className="btn-primary">
                <Send className="h-4 w-4" aria-hidden="true" /> Post answer
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
