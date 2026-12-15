# QuoraLite Upgrade Plan (v2)

Written before implementation, after inspecting the complete existing codebase
(React 18 + Vite 6 + Tailwind 3, hash router, single LocalStorage key
`quoralite-data-v1`, `seedVersion: 2`, 208 seed questions).

## Codebase inspection — what exists and works

- `src/App.jsx` — hash router, all state actions, toasts, confirm/report dialogs.
- `src/lib/storage.js` — versioned LocalStorage layer: sanitise-on-load,
  seed merge gated by `seedVersion`, export/import/reset. Solid foundation.
- `src/lib/seed.js` + `webQuestions.js` — 8 samples + 200 interview Q&A,
  stable ids, plain-text bodies (• bullets, ``` code fences, `A | B` tables).
- Pages: Home (search/sort/category/load-more/trending/recent), Ask/Edit,
  Question (answers CRUD), Categories, Bookmarks, Profile (avatar, reports,
  export/import/reset). Components: Navbar, QuestionCard, Avatar, dialogs, toasts.

## Bugs / architectural problems found

1. **Corrupt-storage data loss**: `loadData()` catches any parse/shape error
   and silently overwrites storage with seed data — existing user content is
   destroyed with only a console warning. Must back up the raw value first.
2. **Quota failure is silent-ish**: `saveData` returns false and the app warns
   once, but the in-memory state then diverges from storage with no recovery
   path, no usage display, and no export prompt.
3. **Plain-text only**: descriptions/answers render as raw text; the 200
   detailed answers show literal `•`, ``` fences and `A | B` table lines.
4. **Search is shallow**: title/description/tags/author/category only, no
   relevance ranking, no answer-body search, no author/tag/followed/
   unanswered/with-images filters, only 3 sorts.
5. **No tests at all**; logic is embedded in components (filter/sort in
   HomePage, validation in pages), so it cannot be unit-tested.
6. **Dialogs**: no focus management (focus not moved in / returned / trapped),
   ReportDialog has no Escape handler.
7. **Accessibility gaps**: no skip link, no keyboard shortcuts, global
   `* { transition }` ignores `prefers-reduced-motion`, some low-contrast
   `stone-400` text on white.
8. **No PWA/offline**: no manifest, icons, or service worker.
9. **Import replaces everything** with no merge option and no validation of
   file size; unknown future fields are dropped silently (acceptable, but
   new fields must round-trip).
10. **Profile is thin**: counts only; no reputation, badges, analytics,
    storage usage, or following.
11. Minor: `ProfilePage` remount key uses avatar length (hacky); answer sort
    lacks "most liked"; tags on cards are not clickable; authors are not
    followable; no drafts — navigating away loses typed text.

## Implementation plan (incremental, reuse existing features)

### Data model v2 (same storage key, safe migration)
- Keep key `quoralite-data-v1`; bump `DATA_VERSION` 1 → 2; `seedVersion`
  stays 2 (no new seed content, deleted seed items must not resurrect).
- `sanitizeData()` becomes the migration: old shapes gain defaults for new
  fields — `follows {categories, tags, authors}`, `notifications []`,
  `drafts {question, answers{}}`, `badges {}` — and per-post
  `format: 'text'|'html'` + `images: [{id, src, alt}]`. Nothing existing is
  dropped; unknown fields still stripped; rich-text HTML is re-sanitised and
  image data URLs validated on every load/import.
- Corrupt data: raw value copied to `quoralite-data-backup-<ts>` before any
  reset, and the user is told (notification + toast). Never silently delete.

### New pure-logic lib modules (testable with node:test, no new deps)
- `lib/sanitize.js` — strict allowlist HTML sanitizer (hand-written parser),
  `htmlToText`, `plainTextToHtml` (bullets/code fences/tables → real markup),
  URL safety. `dangerouslySetInnerHTML` may ONLY receive its output.
- `lib/reputation.js` — points, levels, badge definitions/evaluation,
  per-author stats. Honest local design: only activity visible in this
  browser counts; seed authors labelled as sample data.
- `lib/search.js` — filter + relevance scoring + all sorts.
- `lib/notifications.js` — create/add (capped), mark read/all, clear.
- `lib/validation.js` — question/answer/profile/link/image validators.
- `lib/drafts.js` — question/answer draft set/get/clear helpers.
- `lib/images.js` — image file validation, canvas downscale/compress,
  storage-usage estimation.

### UI
- Premium redesign via Tailwind theme + `index.css` (rich-text typography,
  focus-visible, reduced-motion, skip link), redesigned Navbar (bell +
  unread count, Following, shortcuts help), hero + filter bar on Home,
  richer QuestionCard (thumbnail, author reputation, follow, tag filters).
- `components/RichEditor.jsx` — contentEditable + toolbar (bold/italic/
  underline/strike, H3, lists, quote, code, link), paste-as-text, preview.
- `components/RichText.jsx` — renders sanitized HTML or converted plain text.
- `components/ImageAttachments.jsx` — attach/preview/remove/alt-text.
- New pages: Following, Notifications; Categories gains follow buttons +
  popular tags + top contributors; Profile gains analytics/badges/storage.
- ErrorBoundary with export-data recovery; keyboard shortcuts (`/`, `n`, `?`)
  that never fire while typing; dialog focus handling + Escape everywhere.

### PWA
- `public/manifest.webmanifest` (relative start_url/scope for the
  `/qa-community-website/` subpath), generated PNG icons 192/512/maskable,
  `public/sw.js` versioned cache (network-first navigations, cache-first
  hashed assets, offline fallback), registered in production only.

### Tests & docs
- `tests/*.test.js` with `node:test`, `npm test` script: migration from
  v1/v2 shapes, seed-merge idempotence, sanitizer XSS suite, reputation/
  badges, search/filter/sort, notifications, export/import round-trip with
  rich text + images + follows, drafts, validation.
- README rewritten for new features/limitations; source zip rebuilt.

## Non-goals / honesty constraints
- Still LocalStorage-only: following, reputation, badges and notifications
  are computed from activity in THIS browser only. The UI and README say so
  plainly; profiles are not secure authentication; no fake multi-user claims.
- No new runtime dependencies. Tests use Node's built-in runner.
