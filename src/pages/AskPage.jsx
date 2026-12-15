import { useEffect, useRef, useState } from 'react';
import { Send, Info, Eye, PencilLine, Trash2, Save } from 'lucide-react';
import { CATEGORIES, LIMITS } from '../lib/constants.js';
import { validateQuestion } from '../lib/validation.js';
import { sanitizeHtml } from '../lib/sanitize.js';
import { timeAgo } from '../lib/utils.js';
import RichEditor from '../components/RichEditor.jsx';
import RichText, { PostImages } from '../components/RichText.jsx';
import ImageAttachments from '../components/ImageAttachments.jsx';
import Avatar from '../components/Avatar.jsx';

/**
 * Ask / edit question with rich-text details, image attachments, autosaved
 * draft (new questions) and a preview tab.
 */
export default function AskPage({
  initial, profileName, profileAvatar, onSubmit,
  draft, onSaveDraft, onDiscardDraft, toast,
}) {
  const editing = Boolean(initial);
  const [restored, setRestored] = useState(!editing && Boolean(draft));
  const [title, setTitle] = useState(initial?.title || draft?.title || '');
  const [description, setDescription] = useState(
    initial?.description || draft?.description || '',
  );
  const [format, setFormat] = useState(initial?.format || draft?.format || 'html');
  const [category, setCategory] = useState(
    initial?.category || draft?.category || CATEGORIES[0],
  );
  const [tagsInput, setTagsInput] = useState(
    initial ? initial.tags.join(', ') : draft?.tagsInput || '',
  );
  const [images, setImages] = useState(initial?.images || draft?.images || []);
  const [errors, setErrors] = useState({});
  const [tab, setTab] = useState('write');
  const [draftSavedAt, setDraftSavedAt] = useState(draft?.updatedAt || null);
  const firstRender = useRef(true);

  // Autosave the new-question draft as the user types (debounced).
  useEffect(() => {
    if (editing) return undefined;
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => {
      onSaveDraft({ title, description, format, category, tagsInput, images });
      setDraftSavedAt(new Date().toISOString());
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, format, category, tagsInput, images, editing]);

  const discard = () => {
    onDiscardDraft();
    setTitle('');
    setDescription('');
    setFormat('html');
    setCategory(CATEGORIES[0]);
    setTagsInput('');
    setImages([]);
    setErrors({});
    setDraftSavedAt(null);
    setRestored(false);
    toast('Draft discarded.', 'info');
  };

  const submit = (e) => {
    e.preventDefault();
    const { errors: next, tags, valid } = validateQuestion({
      title, description, format, category, tagsInput, images,
    });
    setErrors(next);
    if (!valid) {
      setTab('write');
      toast('Please fix the highlighted fields.', 'error');
      return;
    }
    onSubmit({
      title: title.trim(),
      description: format === 'html' ? sanitizeHtml(description) : description.trim(),
      format,
      category,
      tags,
      images,
    });
  };

  const previewTags = tagsInput
    .split(',').map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card animate-fade-up p-5 sm:p-6">
        <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
          {editing ? 'Edit your question' : 'Ask a question'}
        </h1>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-stone-600 dark:text-stone-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" aria-hidden="true" />
          <span>
            Posting as <strong>{profileName || 'Anonymous (this device)'}</strong>.
            Your question is saved only in this browser&apos;s LocalStorage —
            this is a browser-local community, not a shared platform.
            {!profileName && (
              <>
                {' '}Set your name in{' '}
                <a href="#/profile" className="font-medium text-brand-600 underline dark:text-brand-200">Profile</a>{' '}
                first if you like.
              </>
            )}
          </span>
        </p>

        {!editing && (restored || draftSavedAt) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:bg-sky-500/10 dark:text-sky-200" role="status">
            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">
              {restored
                ? `Draft restored${draft?.updatedAt ? ` (saved ${timeAgo(draft.updatedAt)})` : ''}. It autosaves as you type.`
                : `Draft autosaved ${draftSavedAt ? timeAgo(draftSavedAt) : ''} in this browser.`}
            </span>
            <button type="button" className="btn-ghost !px-2 !py-1 !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10" onClick={discard}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Discard draft
            </button>
          </div>
        )}

        <div className="mt-5 flex gap-1 rounded-full bg-stone-100 p-1 dark:bg-stone-800" role="tablist" aria-label="Write or preview">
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
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-100'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {tab === 'preview' ? (
          <div className="mt-5" role="tabpanel" aria-label="Question preview">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
              Preview — exactly how it will appear
            </p>
            <article className="card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">{category}</span>
                {previewTags.map((tag) => (
                  <span key={tag} className="chip">#{tag}</span>
                ))}
              </div>
              <h2 className="mt-3 font-serif text-2xl font-bold leading-tight text-stone-900 dark:text-white">
                {title.trim() || 'Your question title'}
              </h2>
              <RichText body={description} format={format} className="mt-3" />
              <PostImages images={images} />
              <div className="mt-5 flex items-center gap-2">
                <Avatar name={profileName || 'You'} src={profileAvatar} size="sm" />
                <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                  {profileName || 'Anonymous (this device)'}
                </p>
              </div>
            </article>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setTab('write')}>
                Back to writing
              </button>
              <button type="button" className="btn-primary" onClick={submit}>
                <Send className="h-4 w-4" aria-hidden="true" />
                {editing ? 'Save changes' : 'Post question'}
              </button>
            </div>
          </div>
        ) : (
          <form className="mt-5 flex flex-col gap-4" onSubmit={submit} noValidate>
            <div>
              <label className="label" htmlFor="q-title">
                Question title <span className="text-brand-500">*</span>
              </label>
              <input
                id="q-title"
                className="input"
                value={title}
                maxLength={LIMITS.titleMax + 20}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How do I learn JavaScript as a beginner?"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'q-title-error' : undefined}
              />
              <div className="mt-1 flex justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>{errors.title ? '' : 'Start with How, What, Why, or Which for clearer answers.'}</span>
                <span>{title.trim().length}/{LIMITS.titleMax}</span>
              </div>
              {errors.title && <p className="field-error" id="q-title-error">{errors.title}</p>}
            </div>

            <RichEditor
              id="q-description"
              label="Details (optional)"
              value={description}
              format={format}
              onChange={(html, fmt) => { setDescription(html); setFormat(fmt); }}
              placeholder="Add background, what you have tried, and what kind of answer would help you most…"
              maxChars={LIMITS.descriptionMax}
              error={errors.description}
            />

            <ImageAttachments
              images={images}
              onChange={setImages}
              error={errors.images}
              toast={toast}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="q-category">
                  Category <span className="text-brand-500">*</span>
                </label>
                <select
                  id="q-category"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-invalid={Boolean(errors.category)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {errors.category && <p className="field-error">{errors.category}</p>}
              </div>
              <div>
                <label className="label" htmlFor="q-tags">Tags (comma separated)</label>
                <input
                  id="q-tags"
                  className="input"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="javascript, beginner, career"
                  aria-invalid={Boolean(errors.tags)}
                />
                {errors.tags && <p className="field-error">{errors.tags}</p>}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <a href={editing ? `#/question/${initial.id}` : '#/'} className="btn-outline">
                Cancel
              </a>
              <button type="submit" className="btn-primary">
                <Send className="h-4 w-4" aria-hidden="true" />
                {editing ? 'Save changes' : 'Post question'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
