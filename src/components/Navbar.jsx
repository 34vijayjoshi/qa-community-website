import { useState } from 'react';
import {
  Home, LayoutGrid, CircleHelp, Bookmark, User, Search, Moon, Sun, Menu, X, Plus,
} from 'lucide-react';
import Avatar from './Avatar.jsx';

const LINKS = [
  { route: 'home', label: 'Home', icon: Home, hash: '#/' },
  { route: 'categories', label: 'Categories', icon: LayoutGrid, hash: '#/categories' },
  { route: 'ask', label: 'Ask Question', icon: CircleHelp, hash: '#/ask' },
  { route: 'bookmarks', label: 'Bookmarks', icon: Bookmark, hash: '#/bookmarks' },
  { route: 'profile', label: 'Profile', icon: User, hash: '#/profile' },
];

export default function Navbar({ route, profile, theme, onToggleTheme, search, onSearch }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const linkCls = (r) =>
    `flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition ${
      route === r
        ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-100'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 shadow-sm backdrop-blur dark:border-stone-800 dark:bg-stone-900/95">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
          <a href="#/" className="flex shrink-0 items-center gap-2" aria-label="QuoraLite home">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 font-serif text-xl font-bold text-white">
              Q
            </span>
            <span className="hidden font-serif text-xl font-bold text-brand-500 sm:block">
              QuoraLite
            </span>
          </a>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {LINKS.map(({ route: r, label, icon: Icon, hash }) => (
              <a key={r} href={hash} className={linkCls(r)} aria-current={route === r ? 'page' : undefined}>
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>

          <div className="relative min-w-0 flex-1 sm:max-w-xs sm:ml-auto">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search questions…"
              aria-label="Search questions"
              className="input rounded-full py-2 pl-9 pr-3"
            />
          </div>

          <a href="#/ask" className="btn-primary hidden shrink-0 md:inline-flex">
            <Plus className="h-4 w-4" aria-hidden="true" /> Ask
          </a>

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
            className="btn-ghost shrink-0 !px-2 lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {menuOpen && (
          <nav className="border-t border-stone-200 px-3 py-2 dark:border-stone-800 lg:hidden" aria-label="Mobile">
            {LINKS.map(({ route: r, label, icon: Icon, hash }) => (
              <a
                key={r}
                href={hash}
                className={`${linkCls(r)} w-full`}
                onClick={() => setMenuOpen(false)}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-900/95 md:hidden"
        aria-label="Bottom"
      >
        <div className="grid grid-cols-5">
          {LINKS.map(({ route: r, label, icon: Icon, hash }) => (
            <a
              key={r}
              href={hash}
              aria-current={route === r ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                route === r
                  ? 'text-brand-600 dark:text-brand-100'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label === 'Ask Question' ? 'Ask' : label}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}
