# QuoraLite — Browser-Local Q&A Community Website

A modern, responsive Question & Answer website inspired by Quora, built
**completely on the frontend**. There is no backend, no database, no API,
no authentication server, and no paid service. Everything runs in the
visitor's browser and all data is stored in **browser LocalStorage**.

> **Important:** QuoraLite is a **browser-local community, not a shared
> multi-user platform**. Each visitor gets their own copy of the data in
> their own browser, starting from the seed questions. Questions you post,
> people you follow, your reputation, badges and notifications exist only
> on that device/browser and are not visible to anyone else. Local profiles
> are **not secure authentication** — there is no password, and anyone using
> the same browser can see and edit the profile. Never enter passwords or
> sensitive personal information.

Live site: https://34vijayjoshi.github.io/qa-community-website/
Repository: https://github.com/34vijayjoshi/qa-community-website

## Features

### Content
- **208 seed questions**: 200 web development interview questions with
  detailed answers (HTML, CSS, JavaScript, React, Node.js, Database,
  Web Security, APIs & Backend, Deployment & DevOps, Advanced — search by
  topic, tag like `javascript`, or number like `q75`) plus 8 general
  sample questions. Detailed answers render with real bullet lists, code
  blocks and comparison tables.
- **Home feed** with premium cards (author, reputation, category, tags,
  image thumbnail, likes, answer count), trending, top contributors and
  recently viewed sidebars, load-more pagination.
- **Search, filter, sort**: instant search over titles, bodies, answer
  text, tags, authors and categories; filters for category, tag, author,
  following, bookmarked, unanswered, with-images and mine; sorts by
  relevance, newest, oldest, most liked and most answered.

### Writing
- **Rich-text editor** for questions and answers: bold, italic, underline,
  strikethrough, headings, bullet/numbered lists, quotes, inline code and
  links. Stored HTML passes through a strict allowlist sanitizer
  (`src/lib/sanitize.js`) — scripts, event handlers, `javascript:` URLs,
  iframes and style attributes are stripped on save, load and import.
  Paste is forced to plain text.
- **Image attachments** (up to 4 per post): validated, downscaled to max
  1280px and JPEG-compressed in the browser, stored as data URLs in
  LocalStorage, with alt-text fields and previews.
- **Drafts + preview**: question drafts and per-question answer drafts
  autosave to LocalStorage as you type, restore on return, can be
  discarded, and every composer has a Write/Preview tab showing exactly
  how the post will render.
- Ask/edit/delete your own questions; answer, edit/delete your own answers;
  like/unlike, bookmark, copy link, report (reports stay local).

### Community (local)
- **Following**: follow categories, tags and contributors; a dedicated
  Following feed collects their questions. Counts are shown everywhere.
- **Reputation & badges**: points for asking (+10), answering (+15), likes
  received (+5, self-likes excluded), completing your profile, following
  topics/contributors and bookmarking; 7 levels from Newcomer to
  QuoraLite Legend; 15 achievement badges with locked hints. Everything is
  computed from activity stored in this browser — seed authors carry sample
  like counts and are labelled as sample data.
- **Profile analytics**: reputation and level progress, badge wall,
  stat cards, activity-by-category chart, recent activity, storage usage,
  own questions/answers, reports, export/import/reset.
- **Notification centre**: bell with unread count plus a full page.
  Notifications are generated locally from real events in this browser
  (badge earned, follow, draft/post/data events) — mark read, mark all
  read, delete, clear, with links to the relevant page.

### Platform
- **PWA + offline**: installable (`manifest.webmanifest`, 192/512/maskable
  icons), service worker caches the app shell and built assets with a
  versioned cache; navigations are network-first so deploys stay fresh,
  and the app works offline after the first visit. Relative paths make it
  work from the GitHub Pages subpath `/qa-community-website/`.
- **Accessibility**: skip-to-content link, semantic landmarks, aria labels,
  visible focus rings, dialog focus handling + Escape, alt text,
  `prefers-reduced-motion` support, and keyboard shortcuts (`/` search,
  `n` ask, `g` then `h/f/b/p` navigation, `?` help) that never fire while
  typing.
- **Light/dark mode**, responsive mobile/tablet/desktop layouts, mobile
  bottom navigation, toasts, confirmation dialogs, empty states, and an
  error boundary with a download-my-data recovery option.
- **Data protection**: safe migrations preserve existing LocalStorage data
  (see below); corrupt data is backed up under a separate key before any
  fallback, never silently deleted; quota errors warn with an export
  recovery path and never wipe the previously stored value.

## Tech Stack

- React 18 (JavaScript only — no TypeScript)
- Vite 6, Tailwind CSS 3, Lucide React icons
- Browser LocalStorage (the only "database"); hand-written sanitizer,
  service worker and test suite — **no extra runtime dependencies**
- Small built-in **hash router** (`#/`, `#/ask`, `#/question/<id>`,
  `#/following`, `#/notifications`, …) so deep links work on static
  hosting with no server rewrites. Vite `base: './'` makes the build work
  from any sub-path.
- No external fonts, CDNs, APIs or API keys at runtime.

## Run Locally

```bash
npm install
npm run dev        # development server
npm test           # automated tests (node:test, no extra deps)
npm run build      # production build into dist/
npm run preview    # preview the production build
```

## Project Structure

```text
├── index.html                  # entry, PWA meta + manifest links
├── public/
│   ├── manifest.webmanifest    # PWA manifest (relative start_url/scope)
│   ├── sw.js                   # service worker (offline app shell)
│   └── icons/                  # 192 / 512 / maskable / apple-touch icons
├── src/
│   ├── App.jsx                 # hash router, state actions, shortcuts
│   ├── main.jsx                # entry, error boundary, SW registration
│   ├── index.css               # design system + rich-text typography
│   ├── components/             # Navbar, QuestionCard, RichEditor, RichText,
│   │                           # ImageAttachments, FollowButton, dialogs…
│   ├── pages/                  # Home, Ask, Question, Topics (Categories),
│   │                           # Following, Notifications, Bookmarks, Profile
│   └── lib/                    # pure, unit-tested logic:
│       ├── storage.js          # LocalStorage layer + migrations
│       ├── sanitize.js         # allowlist HTML sanitizer + text conversion
│       ├── reputation.js       # points, levels, badges
│       ├── search.js           # search / filter / sort
│       ├── notifications.js    # local notification helpers
│       ├── drafts.js           # draft autosave helpers
│       ├── validation.js       # form + image + link validation
│       ├── images.js           # image compression + storage usage
│       ├── seed.js             # sample + interview seed content
│       └── webQuestions.js     # the 200 interview Q&A (generated)
├── tests/                      # node:test suite (migration, sanitizer,
│                               # reputation, search, notifications, drafts…)
├── UPGRADE_PLAN.md             # inspection notes + v2 implementation plan
└── .github/workflows/deploy.yml
```

## Data, Storage & Migration

- One LocalStorage key: `quoralite-data-v1` (unchanged across versions, so
  existing visitors keep everything). Current `version: 2`,
  `seedVersion: 2`.
- On load/import, data is validated and sanitised: new fields (follows,
  notifications, drafts, badges, per-post `format`/`images`) get safe
  defaults, rich-text HTML is re-sanitised, image data URLs are
  re-validated, and unknown/dangerous fields are stripped. Seed content
  merges exactly once per seed version, so deleted seed items never
  resurrect.
- Seeded state is about **271 KiB**. LocalStorage is typically capped
  around **5 MB per origin**; compressed images are the main growth factor.
  The Profile page shows live usage — export a JSON backup regularly.
- **Export/import**: JSON includes questions, answers, images, follows,
  drafts, badges and notifications. Importing replaces current data (with
  confirmation) after schema validation; old backups are migrated and gain
  any missing seed content. Reset restores the 208 seed questions.

## Deploying to GitHub Pages

This repo already includes `.github/workflows/deploy.yml`:

1. Push to the `main` branch.
2. In the repo, open **Settings → Pages** and set **Source** to
   **GitHub Actions** (one-time).
3. Every push to `main` then builds with Vite and deploys `dist/`
   automatically. The site is served from
   `https://<username>.github.io/<repo>/` — relative asset, manifest and
   service-worker paths make the subpath work with no extra config.

Netlify works too: build command `npm run build`, publish directory `dist`.

## Limitations (honest list)

- **Per-browser data**: posts, follows, reputation, badges and
  notifications do not sync or share between people or devices. Copied
  question links only open where that data exists (seed questions open
  everywhere; your own posts only in your browser or after importing your
  exported JSON).
- **No real accounts or moderation**: profiles are local labels, reports
  are stored locally only, and seed authors/likes are sample data.
- **Storage cap**: ~5 MB LocalStorage; many image-heavy posts can fill it.
  The app warns and offers export, but cannot exceed the browser limit.
- **Offline** works after the first online visit (the service worker needs
  one successful load to cache the shell and assets).
- Rich text is a focused editor (formatting, lists, quotes, code, links),
  not a full word processor; tables render from seed content but are not
  editable in the toolbar.
