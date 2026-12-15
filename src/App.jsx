import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Toasts from './components/Toasts.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import ReportDialog from './components/ReportDialog.jsx';
import HomePage from './pages/HomePage.jsx';
import AskPage from './pages/AskPage.jsx';
import QuestionPage from './pages/QuestionPage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import BookmarksPage from './pages/BookmarksPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import FollowingPage from './pages/FollowingPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import { LOCAL_AUTHOR_ID } from './lib/constants.js';
import {
  loadDataWithStatus, saveData, exportData as downloadExport,
  parseImportedData, resetData,
} from './lib/storage.js';
import { copyText, makeId, questionUrl } from './lib/utils.js';
import {
  makeNotification, addNotification, markRead, markAllRead,
  clearNotifications, removeNotification,
} from './lib/notifications.js';
import {
  setQuestionDraft, clearQuestionDraft, setAnswerDraft, clearAnswerDraft,
} from './lib/drafts.js';
import { authorReputation, earnedBadgeIds, badgeById } from './lib/reputation.js';

/** Tiny hash router. Hash routing means the site works on GitHub Pages /
 *  Netlify with no server rewrites. */
function parseRoute() {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);
  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'ask') return { name: 'ask' };
  if (parts[0] === 'categories') return { name: 'categories' };
  if (parts[0] === 'bookmarks') return { name: 'bookmarks' };
  if (parts[0] === 'profile') return { name: 'profile' };
  if (parts[0] === 'following') return { name: 'following' };
  if (parts[0] === 'notifications') return { name: 'notifications' };
  if (parts[0] === 'question' && parts[1])
    return { name: 'question', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'edit' && parts[1])
    return { name: 'edit', id: decodeURIComponent(parts[1]) };
  return { name: 'home' };
}

const navigate = (hash) => {
  window.location.hash = hash;
};

function ShortcutsDialog({ open, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  const rows = [
    ['/', 'Focus search'],
    ['n', 'Ask a new question'],
    ['g then h', 'Go home'],
    ['g then f', 'Go to Following'],
    ['g then b', 'Go to Bookmarks'],
    ['g then p', 'Go to Profile'],
    ['?', 'Show this help'],
    ['Esc', 'Close dialogs'],
  ];
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-ink-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
          Keyboard shortcuts
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          Shortcuts never fire while you are typing in a field or the editor.
        </p>
        <dl className="mt-4 flex flex-col gap-2">
          {rows.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between text-sm">
              <dt>
                <kbd className="rounded-md border border-stone-300 bg-stone-50 px-2 py-0.5 font-mono text-xs font-semibold dark:border-stone-700 dark:bg-stone-800">
                  {key}
                </kbd>
              </dt>
              <dd className="text-stone-600 dark:text-stone-300">{label}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex justify-end">
          <button ref={closeRef} type="button" className="btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [initial] = useState(loadDataWithStatus);
  const [data, setData] = useState(initial.data);
  const [route, setRoute] = useState(parseRoute);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [tag, setTag] = useState('');
  const [toasts, setToasts] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const saveWarnedAt = useRef(0);
  const corruptionNoted = useRef(false);

  const toast = useCallback((message, type = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((notification) => {
    setData((prev) => ({
      ...prev,
      notifications: addNotification(prev.notifications, makeNotification(notification)),
    }));
  }, []);

  // Persist every change. A failed (quota) save leaves the previously
  // stored value untouched; warn with a recovery path, throttled.
  useEffect(() => {
    const ok = saveData(data);
    if (!ok && Date.now() - saveWarnedAt.current > 30000) {
      saveWarnedAt.current = Date.now();
      toast(
        'Browser storage is full — your latest change could not be saved. Export a JSON backup from Profile, then remove image-heavy posts.',
        'error',
      );
    }
  }, [data, toast]);

  // Corrupt-storage recovery notice (raw data was backed up, not deleted).
  useEffect(() => {
    if (initial.recoveredFromCorruption && !corruptionNoted.current) {
      corruptionNoted.current = true;
      toast(
        'Your saved data could not be read, so sample questions were restored. The original data was backed up in this browser — export from Profile if you need help recovering it.',
        'error',
      );
      notify({
        type: 'data',
        title: 'Saved data could not be read',
        message: 'Sample questions were restored and the original data was backed up in this browser.',
        link: '#/profile',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.recoveredFromCorruption]);

  // Apply persisted theme.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.theme === 'dark');
  }, [data.theme]);

  // Hash routing.
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Track recently viewed questions.
  useEffect(() => {
    if (route.name !== 'question') return;
    setData((prev) => {
      if (!prev.questions.some((q) => q.id === route.id)) return prev;
      const next = [route.id, ...prev.recentlyViewed.filter((id) => id !== route.id)].slice(0, 10);
      if (next.join() === prev.recentlyViewed.join()) return prev;
      return { ...prev, recentlyViewed: next };
    });
  }, [route]);

  // Badge earning: compare computed badges with recorded ones; celebrate
  // genuinely new badges with a toast + notification, exactly once each.
  const badgeCheckReady = useRef(false);
  useEffect(() => {
    const { stats, points } = authorReputation(data, LOCAL_AUTHOR_ID);
    const earned = earnedBadgeIds(stats, points);
    const fresh = earned.filter((id) => !data.badges[id]);
    if (fresh.length === 0) { badgeCheckReady.current = true; return; }
    const now = new Date().toISOString();
    const firstRun = !badgeCheckReady.current;
    badgeCheckReady.current = true;
    setData((prev) => {
      const badges = { ...prev.badges };
      let notifications = prev.notifications;
      for (const id of fresh) {
        if (badges[id]) continue;
        badges[id] = now;
        // On the very first check after upgrading, record silently —
        // only celebrate badges earned during actual use.
        if (!firstRun) {
          const badge = badgeById(id);
          notifications = addNotification(notifications, makeNotification({
            type: 'badge',
            title: `Badge earned: ${badge?.name || id}`,
            message: badge?.hint || '',
            link: '#/profile',
          }));
        }
      }
      return { ...prev, badges, notifications };
    });
    if (!firstRun) {
      for (const id of fresh) {
        const badge = badgeById(id);
        toast(`🏅 Badge earned: ${badge?.name || id}!`, 'success');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.questions, data.answers, data.bookmarks, data.follows, data.profile, data.likedQuestions, data.likedAnswers]);

  // Keyboard shortcuts (never while typing).
  useEffect(() => {
    let pendingG = 0;
    const onKey = (e) => {
      const el = document.activeElement;
      const typing =
        el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' || el.isContentEditable);
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        document.getElementById('site-search')?.focus();
      } else if (e.key === 'n') {
        navigate('#/ask');
      } else if (e.key === '?') {
        setShortcutsOpen(true);
      } else if (e.key === 'g') {
        pendingG = Date.now();
      } else if (Date.now() - pendingG < 800) {
        const dest = { h: '#/', f: '#/following', b: '#/bookmarks', p: '#/profile' }[e.key];
        if (dest) navigate(dest);
        pendingG = 0;
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const authorName = data.profile.name.trim() || 'Anonymous (this device)';

  const actions = useMemo(
    () => ({
      onToggleLike: (questionId) => {
        const question = data.questions.find((q) => q.id === questionId);
        const liked = data.likedQuestions.includes(questionId);
        setData((prev) => {
          const wasLiked = prev.likedQuestions.includes(questionId);
          return {
            ...prev,
            likedQuestions: wasLiked
              ? prev.likedQuestions.filter((id) => id !== questionId)
              : [...prev.likedQuestions, questionId],
            questions: prev.questions.map((q) =>
              q.id === questionId
                ? { ...q, likes: Math.max(0, q.likes + (wasLiked ? -1 : 1)) }
                : q,
            ),
          };
        });
        if (!liked && question?.authorId === LOCAL_AUTHOR_ID) {
          notify({
            type: 'like', title: 'You liked your own question',
            message: question.title, link: `#/question/${questionId}`,
          });
        }
      },
      toggleAnswerLike: (answerId) => {
        const answer = data.answers.find((a) => a.id === answerId);
        const liked = data.likedAnswers.includes(answerId);
        setData((prev) => {
          const wasLiked = prev.likedAnswers.includes(answerId);
          return {
            ...prev,
            likedAnswers: wasLiked
              ? prev.likedAnswers.filter((id) => id !== answerId)
              : [...prev.likedAnswers, answerId],
            answers: prev.answers.map((a) =>
              a.id === answerId
                ? { ...a, likes: Math.max(0, a.likes + (wasLiked ? -1 : 1)) }
                : a,
            ),
          };
        });
        if (!liked && answer?.authorId === LOCAL_AUTHOR_ID) {
          notify({
            type: 'like', title: 'You liked your own answer',
            message: 'Likes on your own posts do not add reputation points.',
            link: `#/question/${answer.questionId}`,
          });
        }
      },
      onToggleBookmark: (questionId) => {
        const bookmarked = data.bookmarks.includes(questionId);
        const question = data.questions.find((q) => q.id === questionId);
        toast(bookmarked ? 'Bookmark removed.' : 'Question bookmarked.', 'info');
        setData((prev) => ({
          ...prev,
          bookmarks: bookmarked
            ? prev.bookmarks.filter((id) => id !== questionId)
            : [questionId, ...prev.bookmarks],
        }));
        if (!bookmarked && question?.authorId === LOCAL_AUTHOR_ID) {
          notify({
            type: 'bookmark', title: 'You bookmarked your own question',
            message: question.title, link: `#/question/${questionId}`,
          });
        }
      },
      onCopyLink: async (questionId) => {
        const ok = await copyText(questionUrl(questionId));
        toast(
          ok
            ? 'Question link copied. Note: it only opens where this data exists (this browser), unless the other person imported your exported data.'
            : 'Could not copy automatically — copy the address bar URL instead.',
          ok ? 'success' : 'error',
        );
      },
      onReport: (target) => setReportTarget(target),
      selectCategoryAndGoHome: (cat) => {
        setCategory(cat);
        navigate('#/');
      },
      selectTagAndGoHome: (t) => {
        setTag(t);
        navigate('#/');
      },

      // ---- following ----
      toggleFollowCategory: (cat) => {
        const following = data.follows.categories.includes(cat);
        setData((prev) => ({
          ...prev,
          follows: {
            ...prev.follows,
            categories: following
              ? prev.follows.categories.filter((c) => c !== cat)
              : [...prev.follows.categories, cat],
          },
        }));
        toast(following ? `Unfollowed ${cat}.` : `Following ${cat} — see it in your Following feed.`, 'info');
        if (!following) {
          const count = data.questions.filter((q) => q.category === cat).length;
          notify({
            type: 'follow', title: `Following topic: ${cat}`,
            message: `${count} questions in this topic are in your Following feed.`,
            link: '#/following',
          });
        }
      },
      toggleFollowTag: (t) => {
        const following = data.follows.tags.includes(t);
        setData((prev) => ({
          ...prev,
          follows: {
            ...prev.follows,
            tags: following
              ? prev.follows.tags.filter((x) => x !== t)
              : [...prev.follows.tags, t],
          },
        }));
        toast(following ? `Unfollowed #${t}.` : `Following #${t}.`, 'info');
        if (!following) {
          notify({
            type: 'follow', title: `Following tag: #${t}`,
            message: 'Questions with this tag will appear in your Following feed.',
            link: '#/following',
          });
        }
      },
      toggleFollowAuthor: (authorId, name) => {
        const following = data.follows.authors.some((a) => a.id === authorId);
        setData((prev) => ({
          ...prev,
          follows: {
            ...prev.follows,
            authors: following
              ? prev.follows.authors.filter((a) => a.id !== authorId)
              : [...prev.follows.authors, { id: authorId, name }],
          },
        }));
        toast(following ? `Unfollowed ${name}.` : `Following ${name}.`, 'info');
        if (!following) {
          notify({
            type: 'follow', title: `Following contributor: ${name}`,
            message: 'Their questions will appear in your Following feed.',
            link: '#/following',
          });
        }
      },

      // ---- questions / answers ----
      addQuestion: (values) => {
        const question = {
          id: makeId('q'),
          ...values,
          authorId: LOCAL_AUTHOR_ID,
          authorName,
          createdAt: new Date().toISOString(),
          likes: 0,
        };
        setData((prev) => ({
          ...prev,
          questions: [question, ...prev.questions],
          drafts: clearQuestionDraft(prev.drafts),
        }));
        toast('Your question was posted and saved in this browser.');
        notify({
          type: 'question', title: 'Question posted',
          message: question.title, link: `#/question/${question.id}`,
        });
        navigate(`#/question/${question.id}`);
      },
      editQuestion: (questionId, values) => {
        setData((prev) => ({
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === questionId ? { ...q, ...values } : q,
          ),
        }));
        toast('Question updated.');
        navigate(`#/question/${questionId}`);
      },
      deleteQuestion: (question) => {
        setConfirm({
          title: 'Delete this question?',
          message: `“${question.title}” and all its answers will be permanently removed from this browser. This cannot be undone.`,
          confirmLabel: 'Delete question',
          danger: true,
          onConfirm: () => {
            setData((prev) => ({
              ...prev,
              questions: prev.questions.filter((q) => q.id !== question.id),
              answers: prev.answers.filter((a) => a.questionId !== question.id),
              bookmarks: prev.bookmarks.filter((id) => id !== question.id),
              likedQuestions: prev.likedQuestions.filter((id) => id !== question.id),
              recentlyViewed: prev.recentlyViewed.filter((id) => id !== question.id),
              drafts: clearAnswerDraft(prev.drafts, question.id),
            }));
            toast('Question deleted.', 'info');
            navigate('#/');
          },
        });
      },
      addAnswer: (questionId, values) => {
        const answer = {
          id: makeId('a'),
          questionId,
          ...values,
          authorId: LOCAL_AUTHOR_ID,
          authorName,
          createdAt: new Date().toISOString(),
          likes: 0,
        };
        setData((prev) => ({
          ...prev,
          answers: [...prev.answers, answer],
          drafts: clearAnswerDraft(prev.drafts, questionId),
        }));
        toast('Your answer was posted.');
        const question = data.questions.find((q) => q.id === questionId);
        notify({
          type: 'answer', title: 'Answer posted',
          message: question ? `On “${question.title}”` : '',
          link: `#/question/${questionId}`,
        });
      },
      editAnswer: (answerId, values) => {
        setData((prev) => ({
          ...prev,
          answers: prev.answers.map((a) =>
            a.id === answerId ? { ...a, ...values } : a,
          ),
        }));
        toast('Answer updated.');
      },
      deleteAnswer: (answer) => {
        setConfirm({
          title: 'Delete this answer?',
          message: 'Your answer will be permanently removed from this browser. This cannot be undone.',
          confirmLabel: 'Delete answer',
          danger: true,
          onConfirm: () => {
            setData((prev) => ({
              ...prev,
              answers: prev.answers.filter((a) => a.id !== answer.id),
              likedAnswers: prev.likedAnswers.filter((id) => id !== answer.id),
            }));
            toast('Answer deleted.', 'info');
          },
        });
      },

      // ---- drafts ----
      saveQuestionDraft: (draft) => {
        setData((prev) => ({ ...prev, drafts: setQuestionDraft(prev.drafts, draft) }));
      },
      discardQuestionDraft: () => {
        setData((prev) => ({ ...prev, drafts: clearQuestionDraft(prev.drafts) }));
      },
      saveAnswerDraft: (questionId, draft) => {
        setData((prev) => ({
          ...prev,
          drafts: setAnswerDraft(prev.drafts, questionId, draft),
        }));
      },
      discardAnswerDraft: (questionId) => {
        setData((prev) => ({
          ...prev,
          drafts: clearAnswerDraft(prev.drafts, questionId),
        }));
      },

      // ---- notifications ----
      openNotification: (n) => {
        setData((prev) => ({ ...prev, notifications: markRead(prev.notifications, n.id) }));
        if (n.link) navigate(n.link);
      },
      markNotificationRead: (id) => {
        setData((prev) => ({ ...prev, notifications: markRead(prev.notifications, id) }));
      },
      markAllNotificationsRead: () => {
        setData((prev) => ({ ...prev, notifications: markAllRead(prev.notifications) }));
      },
      deleteNotification: (id) => {
        setData((prev) => ({ ...prev, notifications: removeNotification(prev.notifications, id) }));
      },
      requestClearNotifications: () => {
        setConfirm({
          title: 'Clear all notifications?',
          message: 'All notifications in this browser will be deleted. This cannot be undone.',
          confirmLabel: 'Clear all',
          danger: true,
          onConfirm: () => {
            setData((prev) => ({ ...prev, notifications: clearNotifications() }));
            toast('Notifications cleared.', 'info');
          },
        });
      },

      // ---- profile / data ----
      saveProfile: (profile) => {
        setData((prev) => ({
          ...prev,
          profile,
          questions: prev.questions.map((q) =>
            q.authorId === LOCAL_AUTHOR_ID ? { ...q, authorName: profile.name } : q,
          ),
          answers: prev.answers.map((a) =>
            a.authorId === LOCAL_AUTHOR_ID ? { ...a, authorName: profile.name } : a,
          ),
        }));
        toast('Profile saved on this device.');
      },
      deleteReport: (reportId) => {
        setData((prev) => ({
          ...prev,
          reports: prev.reports.filter((r) => r.id !== reportId),
        }));
        toast('Report deleted.', 'info');
      },
      exportData: () => {
        downloadExport(data);
        toast('Data exported as a JSON file.');
        notify({
          type: 'data', title: 'Data exported',
          message: 'A JSON backup of everything in this browser was downloaded.',
          link: '#/profile',
        });
      },
      importData: (text) => {
        let imported;
        try {
          imported = parseImportedData(text);
        } catch (err) {
          toast(err.message, 'error');
          return;
        }
        setConfirm({
          title: 'Import this data?',
          message: `This replaces everything currently in this browser with the imported file (${imported.questions.length} questions, ${imported.answers.length} answers). Export a backup first if you want to keep the current data.`,
          confirmLabel: 'Replace my data',
          danger: true,
          onConfirm: () => {
            const withNote = {
              ...imported,
              notifications: addNotification(imported.notifications, makeNotification({
                type: 'data', title: 'Data imported',
                message: `${imported.questions.length} questions and ${imported.answers.length} answers were imported into this browser.`,
                link: '#/profile',
              })),
            };
            setData(withNote);
            setSearch('');
            setCategory('');
            setTag('');
            badgeCheckReady.current = false;
            toast('Data imported successfully.');
            navigate('#/');
          },
        });
      },
      requestReset: () => {
        setConfirm({
          title: 'Reset all local data?',
          message:
            'Your profile, questions, answers, likes, bookmarks, follows, drafts, badges and reports in this browser will be deleted and replaced with the original sample questions. Export a backup first if you want to keep them. This cannot be undone.',
          confirmLabel: 'Reset everything',
          danger: true,
          onConfirm: () => {
            const fresh = resetData();
            setData({
              ...fresh,
              notifications: [makeNotification({
                type: 'data', title: 'Local data reset',
                message: 'Everything was reset to the sample questions in this browser.',
                link: '#/',
              })],
            });
            setSearch('');
            setCategory('');
            setTag('');
            badgeCheckReady.current = false;
            toast('Local data reset to sample questions.', 'info');
            navigate('#/');
          },
        });
      },
    }),
    [authorName, data, toast, notify],
  );

  const submitReport = (target, reason) => {
    setData((prev) => ({
      ...prev,
      reports: [
        ...prev.reports,
        {
          id: makeId('report'),
          targetType: target.type,
          targetId: target.id,
          reason,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    toast('Report saved in this browser. View it under Profile.', 'info');
  };

  const onSearch = (value) => {
    setSearch(value);
    if (route.name !== 'home') navigate('#/');
  };

  const currentQuestion =
    route.name === 'question' || route.name === 'edit'
      ? data.questions.find((q) => q.id === route.id)
      : null;

  const navRoute =
    route.name === 'question' || route.name === 'edit' ? 'home' : route.name;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Navbar
        route={navRoute}
        profile={data.profile}
        theme={data.theme}
        onToggleTheme={() =>
          setData((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark',
          }))
        }
        search={search}
        onSearch={onSearch}
        notifications={data.notifications}
        onOpenNotification={actions.openNotification}
        onMarkAllNotificationsRead={actions.markAllNotificationsRead}
        onShowShortcuts={() => setShortcutsOpen(true)}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 pb-24 outline-none sm:px-4 md:pb-8"
      >
        {route.name === 'home' && (
          <HomePage
            data={data}
            search={search}
            category={category}
            setCategory={setCategory}
            tag={tag}
            setTag={setTag}
            clearSearch={() => setSearch('')}
            actions={actions}
          />
        )}
        {route.name === 'ask' && (
          <AskPage
            key="ask"
            initial={null}
            profileName={data.profile.name}
            profileAvatar={data.profile.avatar}
            draft={data.drafts.question}
            onSaveDraft={actions.saveQuestionDraft}
            onDiscardDraft={actions.discardQuestionDraft}
            onSubmit={actions.addQuestion}
            toast={toast}
          />
        )}
        {route.name === 'edit' &&
          (currentQuestion && currentQuestion.authorId === LOCAL_AUTHOR_ID ? (
            <AskPage
              key={currentQuestion.id}
              initial={currentQuestion}
              profileName={data.profile.name}
              profileAvatar={data.profile.avatar}
              draft={null}
              onSaveDraft={() => {}}
              onDiscardDraft={() => {}}
              onSubmit={(values) => actions.editQuestion(currentQuestion.id, values)}
              toast={toast}
            />
          ) : (
            <QuestionPage question={null} data={data} actions={actions} toast={toast} />
          ))}
        {route.name === 'question' && (
          <QuestionPage
            key={route.id}
            question={currentQuestion}
            data={data}
            actions={actions}
            toast={toast}
          />
        )}
        {route.name === 'categories' && (
          <CategoriesPage data={data} actions={actions} />
        )}
        {route.name === 'following' && (
          <FollowingPage data={data} actions={actions} />
        )}
        {route.name === 'notifications' && (
          <NotificationsPage data={data} actions={actions} />
        )}
        {route.name === 'bookmarks' && (
          <BookmarksPage data={data} actions={actions} />
        )}
        {route.name === 'profile' && (
          <ProfilePage
            key={`${data.profile.name}-${data.profile.avatar.length}-${data.profile.bio.length}`}
            data={data}
            actions={actions}
            toast={toast}
          />
        )}
      </main>

      <footer className="hidden border-t border-stone-200 py-5 text-center text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400 md:block">
        QuoraLite — a browser-local Q&amp;A community. No backend, no database,
        no tracking, not a shared multi-user platform. All data lives in your
        browser&apos;s LocalStorage. Press <kbd className="font-mono font-semibold">?</kbd> for
        keyboard shortcuts.
      </footer>

      <Toasts toasts={toasts} dismiss={dismissToast} />
      <ConfirmDialog dialog={confirm} onClose={() => setConfirm(null)} />
      <ReportDialog
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={submitReport}
      />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
