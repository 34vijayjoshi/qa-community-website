import { useMemo, useRef, useState } from 'react';
import {
  Camera, ShieldAlert, Download, Upload, Trash2, Flag, X,
  MessageCircleQuestion, MessageCircle, Heart, Award, BarChart3,
  HardDrive, Users, Bookmark, Bell,
} from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CATEGORIES, LIMITS, LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { excerpt, processAvatarFile, timeAgo } from '../lib/utils.js';
import { postText } from '../lib/sanitize.js';
import { validateProfile } from '../lib/validation.js';
import { authorReputation, BADGES, earnedBadgeIds } from '../lib/reputation.js';
import { storageUsage, formatBytes } from '../lib/images.js';
import { unreadCount } from '../lib/notifications.js';

export default function ProfilePage({ data, actions, toast }) {
  const [name, setName] = useState(data.profile.name);
  const [bio, setBio] = useState(data.profile.bio);
  const [avatar, setAvatar] = useState(data.profile.avatar);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const importRef = useRef(null);

  const ownQuestions = useMemo(
    () => data.questions
      .filter((q) => q.authorId === LOCAL_AUTHOR_ID)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [data.questions],
  );
  const ownAnswers = useMemo(
    () => data.answers
      .filter((a) => a.authorId === LOCAL_AUTHOR_ID)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [data.answers],
  );
  const questionTitle = (id) =>
    data.questions.find((q) => q.id === id)?.title || '(deleted question)';

  const rep = authorReputation(data, LOCAL_AUTHOR_ID);
  const earned = new Set(earnedBadgeIds(rep.stats, rep.points));
  const usage = storageUsage(data);

  const categoryActivity = useMemo(() => {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    ownQuestions.forEach((q) => { counts[q.category] += 1; });
    ownAnswers.forEach((a) => {
      const cat = data.questions.find((q) => q.id === a.questionId)?.category;
      if (cat) counts[cat] += 1;
    });
    const max = Math.max(1, ...Object.values(counts));
    return CATEGORIES.map((c) => ({ category: c, count: counts[c], pct: Math.round((counts[c] / max) * 100) }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [ownQuestions, ownAnswers, data.questions]);

  const recentActivity = useMemo(() => {
    const items = [
      ...ownQuestions.map((q) => ({
        id: `q-${q.id}`, icon: '❓', text: `Asked “${q.title}”`,
        at: q.createdAt, link: `#/question/${q.id}`,
      })),
      ...ownAnswers.map((a) => ({
        id: `a-${a.id}`, icon: '💬', text: `Answered “${questionTitle(a.questionId)}”`,
        at: a.createdAt, link: `#/question/${a.questionId}`,
      })),
      ...data.notifications.slice(0, 5).map((n) => ({
        id: `n-${n.id}`, icon: '🔔', text: n.title, at: n.createdAt, link: n.link || '#/notifications',
      })),
    ];
    return items.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownQuestions, ownAnswers, data.notifications, data.questions]);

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
    const { errors: next, valid } = validateProfile({ name, bio });
    setErrors(next);
    if (!valid) return;
    actions.saveProfile({ name: name.trim(), bio: bio.trim(), avatar });
  };

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast('That file is too large to be a QuoraLite backup.', 'error');
      return;
    }
    try {
      const text = await file.text();
      actions.importData(text);
    } catch {
      toast('Could not read that file.', 'error');
    }
  };

  const statCards = [
    { label: 'Reputation', value: rep.points, icon: Award },
    { label: 'Questions', value: rep.stats.questions, icon: MessageCircleQuestion },
    { label: 'Answers', value: rep.stats.answers, icon: MessageCircle },
    { label: 'Likes received', value: rep.stats.likesReceived, icon: Heart },
    { label: 'Likes given', value: rep.stats.likesGiven, icon: Heart },
    { label: 'Bookmarks', value: rep.stats.bookmarks, icon: Bookmark },
    {
      label: 'Following',
      value: rep.stats.topicsFollowed + rep.stats.contributorsFollowed,
      icon: Users,
    },
    { label: 'Unread alerts', value: unreadCount(data.notifications), icon: Bell },
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {/* Header + reputation */}
      <section className="card hero-gradient animate-fade-up p-5 sm:p-6" aria-label="Your reputation">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={data.profile.name || 'You'} src={data.profile.avatar} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-serif text-2xl font-bold text-stone-900 dark:text-white">
              {data.profile.name || 'Your profile'}
            </h1>
            {data.profile.bio && (
              <p className="mt-0.5 text-sm text-stone-600 dark:text-stone-300">{data.profile.bio}</p>
            )}
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-brand-600 ring-1 ring-brand-100 dark:bg-white/10 dark:text-brand-200 dark:ring-brand-500/30">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              Level {rep.level.level} · {rep.level.name} · {rep.points} points
            </p>
          </div>
        </div>
        <div className="mt-4">
          <div
            className="h-2.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800"
            role="progressbar"
            aria-valuenow={Math.round(rep.level.progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress to next level"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all"
              style={{ width: `${Math.max(2, rep.level.progress * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            {rep.level.next
              ? `${rep.level.pointsToNext} points to Level ${rep.level.next.level} (${rep.level.next.name}). Points come from asking, answering, likes on your posts, following topics and completing your profile — all counted locally in this browser.`
              : 'Highest level reached. Points are counted locally in this browser.'}
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl bg-white/80 p-3 text-center ring-1 ring-stone-200/70 dark:bg-white/5 dark:ring-stone-800">
              <Icon className="mx-auto h-4 w-4 text-brand-500" aria-hidden="true" />
              <p className="mt-1 text-lg font-bold leading-none text-stone-900 dark:text-white">{value}</p>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Badges */}
      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Achievement badges">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <Award className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Badges ({earned.size}/{BADGES.length})
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BADGES.map((badge) => {
            const has = earned.has(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-3 text-center ${
                  has
                    ? 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10'
                    : 'border-stone-200 opacity-55 grayscale dark:border-stone-800'
                }`}
                title={has ? `Earned${data.badges[badge.id] ? ` ${timeAgo(data.badges[badge.id])}` : ''}` : badge.hint}
              >
                <p className="text-2xl" aria-hidden="true">{badge.icon}</p>
                <p className="mt-1 text-sm font-bold text-stone-800 dark:text-stone-100">{badge.name}</p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                  {has
                    ? `Earned${data.badges[badge.id] ? ` · ${timeAgo(data.badges[badge.id])}` : ''}`
                    : badge.hint}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Analytics */}
      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Your analytics">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <BarChart3 className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Activity by category
        </h2>
        {categoryActivity.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
            Ask or answer a question and your category activity chart will appear here.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2.5">
            {categoryActivity.map(({ category, count, pct }) => (
              <li key={category} className="flex items-center gap-3 text-sm">
                <span className="w-36 shrink-0 truncate font-medium text-stone-700 dark:text-stone-200">
                  {category}
                </span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="w-8 shrink-0 text-right font-semibold text-stone-800 dark:text-stone-100">
                  {count}
                </span>
              </li>
            ))}
          </ul>
        )}

        <h3 className="mt-6 font-serif text-base font-bold text-stone-900 dark:text-white">
          Recent activity
        </h3>
        {recentActivity.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">Nothing yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {recentActivity.map((item) => (
              <li key={item.id} className="flex items-center gap-2.5">
                <span aria-hidden="true">{item.icon}</span>
                <a href={item.link} className="min-w-0 flex-1 truncate font-medium text-stone-700 hover:text-brand-600 dark:text-stone-200 dark:hover:text-brand-200">
                  {item.text}
                </a>
                <span className="shrink-0 text-xs text-stone-500 dark:text-stone-400">
                  {timeAgo(item.at)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 border-t border-stone-100 pt-4 dark:border-stone-800">
          <h3 className="flex items-center gap-2 font-serif text-base font-bold text-stone-900 dark:text-white">
            <HardDrive className="h-4 w-4 text-brand-500" aria-hidden="true" />
            Local storage usage
          </h3>
          <div
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800"
            role="progressbar"
            aria-valuenow={usage.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Local storage usage"
          >
            <div
              className={`h-full rounded-full ${usage.percent > 80 ? 'bg-red-500' : 'bg-gradient-to-r from-brand-400 to-brand-600'}`}
              style={{ width: `${Math.max(1, usage.percent)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            {usage.label} ({usage.percent}%) used by QuoraLite in this browser.
            {usage.percent > 70
              ? ' Storage is getting full — export a JSON backup below and consider removing image-heavy posts.'
              : ' Export a JSON backup regularly so you never lose your data.'}
          </p>
        </div>
      </section>

      {/* Edit profile */}
      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Edit your local profile">
        <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
          Edit profile
        </h2>
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            This is a <strong>local profile only</strong>, stored in this browser
            on this device. There is no account, password or server, and this is
            a <strong>browser-local community, not a shared multi-user platform</strong>.
            It is <strong>not secure authentication</strong> — anyone using this
            browser can see and edit it. Never enter passwords or sensitive
            personal information.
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
              <button type="button" className="btn-outline" onClick={() => fileRef.current?.click()}>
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
              <div className="mt-1 text-right text-xs text-stone-500 dark:text-stone-400">
                {bio.length}/{LIMITS.bioMax}
              </div>
              {errors.bio && <p className="field-error">{errors.bio}</p>}
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button type="submit" className="btn-primary">Save profile</button>
          </div>
        </form>
      </section>

      {/* Own content */}
      <section aria-label="Your questions">
        <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <MessageCircleQuestion className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Your questions ({ownQuestions.length})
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
                <a href={`#/question/${q.id}`} className="font-serif font-bold text-stone-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-200">
                  {q.title}
                </a>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-stone-500 dark:text-stone-400">
                  <span>{q.category}</span>
                  <span>{timeAgo(q.createdAt)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3" aria-hidden="true" /> {q.likes}
                  </span>
                  <span>{data.answers.filter((a) => a.questionId === q.id).length} answers</span>
                  {q.images?.length > 0 && <span>{q.images.length} image{q.images.length === 1 ? '' : 's'}</span>}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Your answers">
        <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <MessageCircle className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Your answers ({ownAnswers.length})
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
                  <a href={`#/question/${a.questionId}`} className="font-medium text-brand-600 hover:underline dark:text-brand-200">
                    {questionTitle(a.questionId)}
                  </a>
                </p>
                <p className="mt-1.5 text-sm text-stone-700 dark:text-stone-300">
                  {excerpt(postText(a), 200)}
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

      {/* Reports */}
      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Your saved reports">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <Flag className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Reports saved on this device ({data.reports.length})
        </h2>
        {data.reports.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
            No reports yet. Reports you save are stored only in this browser —
            they are not sent anywhere, because there is no server.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {[...data.reports].reverse().map((r) => (
              <li key={r.id} className="flex items-start gap-3 rounded-xl border border-stone-200 p-3 text-sm dark:border-stone-800">
                <div className="min-w-0 flex-1">
                  <p className="font-medium capitalize text-stone-800 dark:text-stone-100">
                    {r.targetType} · {timeAgo(r.createdAt)}
                  </p>
                  <p className="mt-0.5 break-words text-stone-600 dark:text-stone-300">{r.reason}</p>
                  {r.targetType === 'question' &&
                    data.questions.some((q) => q.id === r.targetId) && (
                      <a href={`#/question/${r.targetId}`} className="text-brand-600 hover:underline dark:text-brand-200">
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

      {/* Data */}
      <section className="card animate-fade-up p-5 sm:p-6" aria-label="Data settings">
        <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
          Your data (LocalStorage)
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          Currently using {formatBytes(usage.bytes)}. Export a JSON backup
          (questions, answers, images, follows, drafts, badges and
          notifications included), import one on another browser, or reset
          everything back to the sample questions. Importing replaces the data
          currently in this browser.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-outline" onClick={actions.exportData}>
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
          <button type="button" className="btn-outline" onClick={() => importRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" /> Import data (JSON)
          </button>
          <button
            type="button"
            className="btn-outline !border-red-300 !text-red-600 hover:!bg-red-50 dark:!border-red-500/40 dark:hover:!bg-red-500/10"
            onClick={actions.requestReset}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Reset local data
          </button>
        </div>
      </section>
    </div>
  );
}
