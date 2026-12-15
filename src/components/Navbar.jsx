import { useEffect, useRef, useState } from 'react';
import {
  Home, LayoutGrid, CircleHelp, Bookmark, User, Search, Moon, Sun,
  Menu, X, Plus, Bell, Users, Keyboard, CheckCheck,
} from 'lucide-react';
import Avatar from './Avatar.jsx';
import { unreadCount } from '../lib/notifications.js';
import { timeAgo } from '../lib/utils.js';

const LINKS = [
  { route: 'home', label: 'Home', icon: Home, hash: '#/' },
  { route: 'following', label: 'Following', icon: Users, hash: '#/following' },
  { route: 'categories', label: 'Topics', icon: LayoutGrid, hash: '#/categories' },
  { route: 'ask', label: 'Ask', icon: CircleHelp, hash: '#/ask' },
  { route: 'bookmarks', label: 'Bookmarks', icon: Bookmark, hash: '#/bookmarks' },
  { route: 'profile', label: 'Profile', icon: User, hash: '#/profile' },
];

const BOTTOM_LINKS = LINKS.filter((l) =>
  ['home', 'following', 'ask', 'bookmarks', 'profile'].includes(l.route));

export default function Navbar({
  route, profile, theme, onToggleTheme, search, onSearch,
  notifications, onOpenNotification, onMarkAllNotificationsRead, onShowShortcuts,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);
  const unread = unreadCount(notifications);

  useEffect(() => {
    if (!bellOpen) return undefined;
    const onClick = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setBellOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [bellOpen]);

  const linkCls = (r) =>
    `flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${
      route === r
        ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-200'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-stone-200/90 bg-white/90 shadow-sm backdrop-blur-md dark:border-stone-800 dark:bg-ink-900/90">
        <div className="mx-auto flex max-w-6xl items-center gap-1.5 px-3 py-2 sm:gap-2 sm:px-4">
          <a href="#/" className="flex shrink-0 items-center gap-2" aria-label="QuoraLite home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-serif text-xl font-bold text-white shadow-sm">
              Q
            </span>
            <span className="hidden font-serif text-xl font-bold tracking-tight text-brand-600 dark:text-brand-200 md:block">
              QuoraLite
            </span>
          </a>

          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main">
            {LINKS.map(({ route: r, label, icon: Icon, hash }) => (
              <a key={r} href={hash} className={linkCls(r)} aria-current={route === r ? 'page' : undefined}>
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>

          <div className="relative min-w-0 flex-1 sm:ml-auto sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              id="site-search"
              type="search"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search questions…  ( / )"
              aria-label="Search questions"
              className="input !rounded-full py-2 pl-9 pr-3"
            />
          </div>

          <a href="#/ask" className="btn-primary hidden shrink-0 lg:inline-flex">
            <Plus className="h-4 w-4" aria-hidden="true" /> Ask
          </a>

          <div className="relative shrink-0" ref={bellRef}>
            <button
              type="button"
              className="btn-ghost relative !px-2"
              aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              aria-expanded={bellOpen}
              aria-haspopup="true"
              onClick={() => setBellOpen((v) => !v)}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            {bellOpen && (
              <div
                className="animate-pop-in absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lift dark:border-stone-700 dark:bg-ink-900"
                role="menu"
                aria-label="Notifications"
              >
                <div className="flex items-center justify-between border-b border-stone-100 px-4 py-2.5 dark:border-stone-800">
                  <p className="text-sm font-bold text-stone-900 dark:text-white">Notifications</p>
                  <button
                    type="button"
                    className="btn-ghost !px-2 !py-1 !text-xs"
                    onClick={onMarkAllNotificationsRead}
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-stone-500 dark:text-stone-400">
                    Nothing yet. Badges you earn and activity in this browser
                    will appear here.
                  </p>
                ) : (
                  <ul className="max-h-80 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <li key={n.id}>
                        <button
                          type="button"
                          role="menuitem"
                          className={`block w-full px-4 py-2.5 text-left transition hover:bg-stone-50 dark:hover:bg-stone-800/60 ${n.read ? 'opacity-70' : ''}`}
                          onClick={() => { setBellOpen(false); onOpenNotification(n); }}
                        >
                          <span className="flex items-center gap-2 text-sm font-semibold text-stone-800 dark:text-stone-100">
                            {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
                            {n.title}
                          </span>
                          {n.message && (
                            <span className="mt-0.5 block truncate text-xs text-stone-500 dark:text-stone-400">
                              {n.message}
                            </span>
                          )}
                          <span className="mt-0.5 block text-[11px] text-stone-400">{timeAgo(n.createdAt)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <a
                  href="#/notifications"
                  className="block border-t border-stone-100 px-4 py-2.5 text-center text-sm font-semibold text-brand-600 hover:bg-brand-50 dark:border-stone-800 dark:text-brand-200 dark:hover:bg-brand-500/10"
                  onClick={() => setBellOpen(false)}
                >
                  View all notifications
                </a>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onShowShortcuts}
            className="btn-ghost hidden shrink-0 !px-2 md:inline-flex"
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-ghost shrink-0 !px-2"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <a href="#/profile" className="hidden shrink-0 sm:block" aria-label="Your profile">
            <Avatar name={profile.name || 'You'} src={profile.avatar} size="sm" />
          </a>

          <button
            type="button"
            className="btn-ghost shrink-0 !px-2 xl:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {menuOpen && (
          <nav className="border-t border-stone-200 px-3 py-2 dark:border-stone-800 xl:hidden" aria-label="Mobile">
            {LINKS.map(({ route: r, label, icon: Icon, hash }) => (
              <a
                key={r}
                href={hash}
                className={`${linkCls(r)} w-full`}
                aria-current={route === r ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label === 'Ask' ? 'Ask Question' : label}
              </a>
            ))}
            <a href="#/notifications" className={`${linkCls('notifications')} w-full`} onClick={() => setMenuOpen(false)}>
              <Bell className="h-4 w-4" aria-hidden="true" />
              Notifications{unread > 0 ? ` (${unread} unread)` : ''}
            </a>
          </nav>
        )}
      </header>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-ink-900/95 md:hidden"
        aria-label="Bottom"
      >
        <div className="grid grid-cols-5">
          {BOTTOM_LINKS.map(({ route: r, label, icon: Icon, hash }) => (
            <a
              key={r}
              href={hash}
              aria-current={route === r ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                route === r
                  ? 'text-brand-600 dark:text-brand-200'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
              {r === 'profile' && unread > 0 && (
                <span className="absolute right-1/2 top-1 h-2 w-2 translate-x-4 rounded-full bg-brand-500" aria-hidden="true" />
              )}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}
