import { useRef, useState } from 'react';
import {
  Camera, ShieldAlert, Download, Upload, Trash2, Flag, X,
  MessageCircleQuestion, MessageCircle, Heart,
} from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LIMITS, LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { excerpt, processAvatarFile, timeAgo } from '../lib/utils.js';

export default function ProfilePage({ data, actions, toast }) {
  const [name, setName] = useState(data.profile.name);
  const [bio, setBio] = useState(data.profile.bio);
  const [avatar, setAvatar] = useState(data.profile.avatar);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const importRef = useRef(null);

  const ownQuestions = data.questions
    .filter((q) => q.authorId === LOCAL_AUTHOR_ID)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const ownAnswers = data.answers
    .filter((a) => a.authorId === LOCAL_AUTHOR_ID)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const questionTitle = (id) =>
    data.questions.find((q) => q.id === id)?.title || '(deleted question)';

  const onPickAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await processAvatarFile(file, LIMITS.avatarMaxBytes);
      setAvatar(dataUrl);
      toast('Profile picture ready — press Save profile to keep it.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const saveProfile = (e) => {
    e.preventDefault();
    const next = {};
    if (!name.trim()) next.name = 'Please enter a display name.';
    else if (name.trim().length > LIMITS.nameMax)
      next.name = `Name must be ${LIMITS.nameMax} characters or fewer.`;
    if (bio.length > LIMITS.bioMax)
      next.bio = `Bio must be ${LIMITS.bioMax} characters or fewer.`;
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    actions.saveProfile({ name: name.trim(), bio: bio.trim(), avatar });
  };

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      actions.importData(text);
    } catch {
      toast('Could not read that file.', 'error');
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Your local profile">
        <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
          Your profile
        </h1>

        <div className="mt-4 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            This is a <strong>local profile only</strong>. It is stored in this
            browser on this device (LocalStorage) — there is no account, no
            password, and no server. It is <strong>not secure authentication</strong>:
            anyone using this browser can see and edit it, and it will not appear
            on other devices. Do not enter passwords or sensitive personal information.
          </p>
        </div>

        <form className="mt-5" onSubmit={saveProfile} noValidate>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name={name || 'You'} src={avatar} size="lg" />
            <div className="flex flex-col gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPickAvatar}
                aria-label="Upload profile picture"
              />
              <button
                type="button"
                className="btn-ghost border border-stone-300 dark:border-stone-700"
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="h-4 w-4" aria-hidden="true" /> Upload picture
              </button>
              {avatar && (
                <button
                  type="button"
                  className="btn-ghost !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10"
                  onClick={() => setAvatar('')}
                >
                  <X className="h-4 w-4" aria-hidden="true" /> Remove picture
                </button>
              )}
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Image under 2 MB; it is resized before saving. Without a picture,
                your initials are shown.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            <div>
              <label className="label" htmlFor="profile-name">
                Display name <span className="text-brand-500">*</span>
              </label>
              <input
                id="profile-name"
                className="input"
                value={name}
                maxLength={LIMITS.nameMax + 10}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rakesh"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>
            <div>
              <label className="label" htmlFor="profile-bio">Bio (optional)</label>
              <textarea
                id="profile-bio"
                className="input"
                rows={3}
                maxLength={LIMITS.bioMax + 20}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="A line or two about what you are learning or interested in…"
                aria-invalid={Boolean(errors.bio)}
              />
              <div className="mt-1 text-right text-xs text-stone-400">
                {bio.length}/{LIMITS.bioMax}
              </div>
              {errors.bio && <p className="field-error">{errors.bio}</p>}
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button type="submit" className="btn-primary">Save profile</button>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap gap-4 border-t border-stone-100 pt-4 text-sm dark:border-stone-800">
          <span><strong>{ownQuestions.length}</strong> questions asked</span>
          <span><strong>{ownAnswers.length}</strong> answers written</span>
          <span><strong>{data.bookmarks.length}</strong> bookmarks</span>
          <span><strong>{data.reports.length}</strong> reports saved</span>
        </div>
      </section>

      <section aria-label="Your questions">
        <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <MessageCircleQuestion className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Your questions
        </h2>
        {ownQuestions.length === 0 ? (
          <EmptyState
            icon={MessageCircleQuestion}
            title="You have not asked anything yet"
            message="Questions you post from this browser will be listed here."
            action={<a href="#/ask" className="btn-primary">Ask a question</a>}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {ownQuestions.map((q) => (
              <div key={q.id} className="card animate-fade-up p-4">
                <a href={`#/question/${q.id}`} className="font-serif font-bold text-stone-900 hover:text-brand-600 dark:text-white">
                  {q.title}
                </a>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-stone-500 dark:text-stone-400">
                  <span>{q.category}</span>
                  <span>{timeAgo(q.createdAt)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3" aria-hidden="true" /> {q.likes}
                  </span>
                  <span>
                    {data.answers.filter((a) => a.questionId === q.id).length} answers
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Your answers">
        <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <MessageCircle className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Your answers
        </h2>
        {ownAnswers.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title="You have not answered anything yet"
            message="Answers you write from this browser will be listed here."
            action={<a href="#/" className="btn-primary">Browse questions</a>}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {ownAnswers.map((a) => (
              <div key={a.id} className="card animate-fade-up p-4">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  On:{' '}
                  <a href={`#/question/${a.questionId}`} className="font-medium text-brand-600 hover:underline">
                    {questionTitle(a.questionId)}
                  </a>
                </p>
                <p className="mt-1.5 text-sm text-stone-700 dark:text-stone-300">
                  {excerpt(a.body, 200)}
                </p>
                <p className="mt-2 flex gap-x-3 text-xs text-stone-500 dark:text-stone-400">
                  <span>{timeAgo(a.createdAt)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3" aria-hidden="true" /> {a.likes}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Your saved reports">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <Flag className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Reports saved on this device
        </h2>
        {data.reports.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
            No reports yet. Reports you save are stored only in this browser —
            they are not sent anywhere, because there is no server.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {[...data.reports].reverse().map((r) => (
              <li
                key={r.id}
                className="flex items-start gap-3 rounded-xl border border-stone-200 p-3 text-sm dark:border-stone-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium capitalize text-stone-800 dark:text-stone-100">
                    {r.targetType} · {timeAgo(r.createdAt)}
                  </p>
                  <p className="mt-0.5 break-words text-stone-600 dark:text-stone-300">
                    {r.reason}
                  </p>
                  {r.targetType === 'question' &&
                    data.questions.some((q) => q.id === r.targetId) && (
                      <a href={`#/question/${r.targetId}`} className="text-brand-600 hover:underline">
                        View question
                      </a>
                    )}
                </div>
                <button
                  type="button"
                  className="btn-ghost !px-2 !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10"
                  aria-label="Delete this report"
                  title="Delete report"
                  onClick={() => actions.deleteReport(r.id)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Data settings">
        <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
          Your data (LocalStorage)
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          Export a JSON backup, import one on another browser, or reset everything
          back to the sample questions. Importing replaces the data currently in
          this browser.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-ghost border border-stone-300 dark:border-stone-700"
            onClick={actions.exportData}
          >
            <Download className="h-4 w-4" aria-hidden="true" /> Export data (JSON)
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={onImportFile}
            aria-label="Import data JSON file"
          />
          <button
            type="button"
            className="btn-ghost border border-stone-300 dark:border-stone-700"
            onClick={() => importRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" /> Import data (JSON)
          </button>
          <button
            type="button"
            className="btn-ghost border border-red-300 !text-red-600 hover:!bg-red-50 dark:border-red-500/40 dark:hover:!bg-red-500/10"
            onClick={actions.requestReset}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Reset local data
          </button>
        </div>
      </section>
    </div>
  );
}
