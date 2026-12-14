import { useState } from 'react';
import { Send, Info } from 'lucide-react';
import { CATEGORIES, LIMITS } from '../lib/constants.js';
import { parseTags } from '../lib/utils.js';

export default function AskPage({ initial, profileName, onSubmit }) {
  const editing = Boolean(initial);
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [category, setCategory] = useState(initial?.category || CATEGORIES[0]);
  const [tagsInput, setTagsInput] = useState(initial ? initial.tags.join(', ') : '');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const next = {};
    const t = title.trim();
    if (!t) next.title = 'Please enter a question title.';
    else if (t.length < LIMITS.titleMin)
      next.title = `Title is too short — use at least ${LIMITS.titleMin} characters so others understand your question.`;
    else if (t.length > LIMITS.titleMax)
      next.title = `Title must be ${LIMITS.titleMax} characters or fewer.`;
    if (description.length > LIMITS.descriptionMax)
      next.description = `Description must be ${LIMITS.descriptionMax} characters or fewer.`;
    if (!CATEGORIES.includes(category)) next.category = 'Please choose a category.';
    const tags = parseTags(tagsInput);
    if (tags.length > LIMITS.maxTags)
      next.tags = `Use at most ${LIMITS.maxTags} tags.`;
    else if (tags.some((tag) => tag.length > LIMITS.tagMaxLength))
      next.tags = `Each tag must be ${LIMITS.tagMaxLength} characters or fewer.`;
    setErrors(next);
    return Object.keys(next).length === 0 ? tags : null;
  };

  const submit = (e) => {
    e.preventDefault();
    const tags = validate();
    if (!tags) return;
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      category,
      tags,
    });
  };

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
            Your question is saved only in this browser&apos;s LocalStorage.
            {!profileName && (
              <>
                {' '}Set your name in{' '}
                <a href="#/profile" className="font-medium text-brand-600 underline">Profile</a>{' '}
                first if you like.
              </>
            )}
          </span>
        </p>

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
            />
            <div className="mt-1 flex justify-between text-xs text-stone-400">
              <span>{errors.title ? '' : 'Start with How, What, Why, or Which for clearer answers.'}</span>
              <span>{title.trim().length}/{LIMITS.titleMax}</span>
            </div>
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>

          <div>
            <label className="label" htmlFor="q-description">Details (optional)</label>
            <textarea
              id="q-description"
              className="input"
              rows={6}
              maxLength={LIMITS.descriptionMax + 100}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add background, what you have tried, and what kind of answer would help you most…"
              aria-invalid={Boolean(errors.description)}
            />
            <div className="mt-1 text-right text-xs text-stone-400">
              {description.length}/{LIMITS.descriptionMax}
            </div>
            {errors.description && <p className="field-error">{errors.description}</p>}
          </div>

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
            <a href={editing ? `#/question/${initial.id}` : '#/'} className="btn-ghost border border-stone-300 dark:border-stone-700">
              Cancel
            </a>
            <button type="submit" className="btn-primary">
              <Send className="h-4 w-4" aria-hidden="true" />
              {editing ? 'Save changes' : 'Post question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
