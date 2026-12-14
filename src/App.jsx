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
import { LOCAL_AUTHOR_ID } from './lib/constants.js';
import {
  loadData, saveData, exportData as downloadExport,
  parseImportedData, resetData,
} from './lib/storage.js';
import { copyText, makeId, questionUrl } from './lib/utils.js';

/** Tiny hash router: '#/', '#/ask', '#/question/<id>', '#/edit/<id>',
 *  '#/categories', '#/bookmarks', '#/profile'. Hash routing means the site
 *  works on GitHub Pages / Netlify with no server rewrites. */
function parseRoute() {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);
  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'ask') return { name: 'ask' };
  if (parts[0] === 'categories') return { name: 'categories' };
  if (parts[0] === 'bookmarks') return { name: 'bookmarks' };
  if (parts[0] === 'profile') return { name: 'profile' };
  if (parts[0] === 'question' && parts[1])
    return { name: 'question', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'edit' && parts[1])
    return { name: 'edit', id: decodeURIComponent(parts[1]) };
  return { name: 'home' };
}

const navigate = (hash) => {
  window.location.hash = hash;
};

export default function App() {
  const [data, setData] = useState(loadData);
  const [route, setRoute] = useState(parseRoute);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [toasts, setToasts] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const saveWarned = useRef(false);

  // Persist every change to LocalStorage automatically.
  useEffect(() => {
    const ok = saveData(data);
    if (!ok && !saveWarned.current) {
      saveWarned.current = true;
      toast('Storage is full or blocked — changes may not survive a refresh.', 'error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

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
      return { ...prev, recentlyViewed: next };
    });
  }, [route]);

  const toast = useCallback((message, type = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const authorName = data.profile.name.trim() || 'Anonymous (this device)';

  const actions = useMemo(
    () => ({
      onToggleLike: (questionId) => {
        setData((prev) => {
          const liked = prev.likedQuestions.includes(questionId);
          return {
            ...prev,
            likedQuestions: liked
              ? prev.likedQuestions.filter((id) => id !== questionId)
              : [...prev.likedQuestions, questionId],
            questions: prev.questions.map((q) =>
              q.id === questionId
                ? { ...q, likes: Math.max(0, q.likes + (liked ? -1 : 1)) }
                : q,
            ),
          };
        });
      },
      toggleAnswerLike: (answerId) => {
        setData((prev) => {
          const liked = prev.likedAnswers.includes(answerId);
          return {
            ...prev,
            likedAnswers: liked
              ? prev.likedAnswers.filter((id) => id !== answerId)
              : [...prev.likedAnswers, answerId],
            answers: prev.answers.map((a) =>
              a.id === answerId
                ? { ...a, likes: Math.max(0, a.likes + (liked ? -1 : 1)) }
                : a,
            ),
          };
        });
      },
      onToggleBookmark: (questionId) => {
        const bookmarked = data.bookmarks.includes(questionId);
        toast(bookmarked ? 'Bookmark removed.' : 'Question bookmarked.', 'info');
        setData((prev) => ({
          ...prev,
          bookmarks: bookmarked
            ? prev.bookmarks.filter((id) => id !== questionId)
            : [questionId, ...prev.bookmarks],
        }));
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
      addQuestion: (values) => {
        const question = {
          id: makeId('q'),
          ...values,
          authorId: LOCAL_AUTHOR_ID,
          authorName,
          createdAt: new Date().toISOString(),
          likes: 0,
        };
        setData((prev) => ({ ...prev, questions: [question, ...prev.questions] }));
        toast('Your question was posted and saved in this browser.');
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
            }));
            toast('Question deleted.', 'info');
            navigate('#/');
          },
        });
      },
      addAnswer: (questionId, body) => {
        const answer = {
          id: makeId('a'),
          questionId,
          body,
          authorId: LOCAL_AUTHOR_ID,
          authorName,
          createdAt: new Date().toISOString(),
          likes: 0,
        };
        setData((prev) => ({ ...prev, answers: [...prev.answers, answer] }));
        toast('Your answer was posted.');
      },
      editAnswer: (answerId, body) => {
        setData((prev) => ({
          ...prev,
          answers: prev.answers.map((a) =>
            a.id === answerId ? { ...a, body } : a,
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
      saveProfile: (profile) => {
        setData((prev) => ({
          ...prev,
          profile,
          // Keep the displayed author name on your own posts in sync.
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
            setData(imported);
            setSearch('');
            setCategory('');
            toast('Data imported successfully.');
            navigate('#/');
          },
        });
      },
      requestReset: () => {
        setConfirm({
          title: 'Reset all local data?',
          message:
            'Your profile, questions, answers, likes, bookmarks and reports in this browser will be deleted and replaced with the original sample questions. This cannot be undone.',
          confirmLabel: 'Reset everything',
          danger: true,
          onConfirm: () => {
            const fresh = resetData();
            setData(fresh);
            setSearch('');
            setCategory('');
            toast('Local data reset to sample questions.', 'info');
            navigate('#/');
          },
        });
      },
    }),
    [authorName, data, toast],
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

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        route={route.name === 'question' || route.name === 'edit' ? 'home' : route.name}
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
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 pb-24 sm:px-4 md:pb-8">
        {route.name === 'home' && (
          <HomePage
            data={data}
            search={search}
            category={category}
            setCategory={setCategory}
            clearSearch={() => setSearch('')}
            actions={actions}
          />
        )}
        {route.name === 'ask' && (
          <AskPage
            key="ask"
            initial={null}
            profileName={data.profile.name}
            onSubmit={actions.addQuestion}
          />
        )}
        {route.name === 'edit' &&
          (currentQuestion && currentQuestion.authorId === LOCAL_AUTHOR_ID ? (
            <AskPage
              key={currentQuestion.id}
              initial={currentQuestion}
              profileName={data.profile.name}
              onSubmit={(values) => actions.editQuestion(currentQuestion.id, values)}
            />
          ) : (
            <QuestionPage question={null} data={data} actions={actions} />
          ))}
        {route.name === 'question' && (
          <QuestionPage question={currentQuestion} data={data} actions={actions} />
        )}
        {route.name === 'categories' && (
          <CategoriesPage
            data={data}
            onSelectCategory={actions.selectCategoryAndGoHome}
          />
        )}
        {route.name === 'bookmarks' && (
          <BookmarksPage
            data={data}
            actions={actions}
            onSelectCategory={actions.selectCategoryAndGoHome}
          />
        )}
        {route.name === 'profile' && (
          <ProfilePage
            key={`${data.profile.name}-${data.profile.avatar.length}`}
            data={data}
            actions={actions}
            toast={toast}
          />
        )}
      </main>

      <footer className="hidden border-t border-stone-200 py-5 text-center text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400 md:block">
        QuoraLite — a frontend-only Q&amp;A site. No backend, no database, no tracking.
        All data lives in your browser&apos;s LocalStorage.
      </footer>

      <Toasts toasts={toasts} dismiss={dismissToast} />
      <ConfirmDialog dialog={confirm} onClose={() => setConfirm(null)} />
      <ReportDialog
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={submitReport}
      />
    </div>
  );
}
