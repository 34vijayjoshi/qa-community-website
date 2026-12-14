# QuoraLite — Frontend-Only Q&A Community Website

A modern, responsive Question & Answer website inspired by Quora, built
**completely on the frontend**. There is no backend, no database, no API,
no authentication server, and no paid service. Everything runs in the
visitor's browser and all data is stored in **browser LocalStorage**.

It can be hosted for free on GitHub Pages or Netlify as plain static files.

## Features

- **Home feed** — question cards with title, description excerpt, category,
  tags, author, date, answer count and like count
- **Instant search** across titles, descriptions, tags, authors and categories
- **Sort** by newest, oldest, or most popular; **filter by category**
- **Load-more pagination**, question/answer/bookmark counters
- **Trending questions** (ranked by local likes) and **recently viewed**
- **Ask a question** with title, details, category and tags, with inline
  validation; saved to LocalStorage; opens the new question on success
- **Answers** — read, post, sort newest/oldest, edit and delete your own
  answers (with confirmation); edit and delete your own questions too
- **Like/unlike** questions and answers, **bookmark** questions,
  **copy question link**, **report** questions/answers (reports are saved
  locally and viewable in Profile)
- **8 categories**: Education, Technology, Programming, Science,
  Career & Jobs, Business, General Knowledge, Health & Fitness
- **Local profile** — display name, bio, and profile picture upload
  (validated and resized in the browser; initials avatar as fallback),
  plus lists of your own questions and answers
- **Light and dark mode** (remembered between visits)
- **Responsive design** — sticky navbar, mobile menu and mobile bottom
  navigation, smooth transitions, toast notifications, confirmation dialogs,
  empty states
- **200 web development interview questions with detailed answers**
  (HTML, CSS, JavaScript, React, Node.js, Database, Web Security,
  APIs & Backend, Deployment & DevOps, Advanced) seeded as
  "QuoraLite Guide" content — search by topic, tag (e.g. `javascript`)
  or question number (e.g. `q75`) — plus 8 general sample questions,
  208 seeded questions in total
- **Automatic seed migration**: existing visitors keep their profile,
  posts, likes and bookmarks, and the 200 interview Q&A are merged into
  their stored data once on next load (tracked by `seedVersion`)
- **Export / import / reset** your data as JSON from the Profile page

## Tech Stack

- React 18 (JavaScript only — no TypeScript)
- Vite 6
- Tailwind CSS 3
- Lucide React icons
- Browser LocalStorage (the only "database")
- No react-router: a small built-in **hash router** (`#/`, `#/ask`,
  `#/question/<id>`, …) so deep links work on static hosting with no
  server rewrites. Vite is configured with `base: './'`, so the built site
  works from any sub-path (e.g. `username.github.io/my-repo/`).

No external fonts, CDNs, APIs or API keys are loaded at runtime — the site
uses the system font stack and works fully offline once loaded.

## Run Locally

Requirements: Node.js 18 or newer.

```bash
npm install     # install dependencies
npm run dev     # start the dev server (prints a local URL)
npm run build   # production build into dist/
npm run preview # preview the production build locally
```

## Project Structure

```
qa-community-website/
├── .github/workflows/deploy.yml   # GitHub Pages deployment (Actions)
├── index.html
├── package.json
├── vite.config.js                 # base: './' for sub-path hosting
├── tailwind.config.js
├── postcss.config.js
├── README.md
└── src/
    ├── main.jsx                   # React entry point
    ├── App.jsx                    # hash router + app state + all actions
    ├── index.css                  # Tailwind + shared component classes
    ├── components/
    │   ├── Navbar.jsx             # sticky nav, search, theme toggle, mobile nav
    │   ├── QuestionCard.jsx
    │   ├── Avatar.jsx             # picture or initials fallback
    │   ├── Toasts.jsx
    │   ├── ConfirmDialog.jsx
    │   ├── ReportDialog.jsx
    │   └── EmptyState.jsx
    ├── pages/
    │   ├── HomePage.jsx           # feed, search/sort/filter, trending, recent
    │   ├── AskPage.jsx            # ask + edit question form
    │   ├── QuestionPage.jsx       # question detail + answers
    │   ├── CategoriesPage.jsx
    │   ├── BookmarksPage.jsx
    │   └── ProfilePage.jsx        # profile, own posts, reports, data tools
    └── lib/
        ├── constants.js           # categories + input limits
        ├── storage.js             # LocalStorage load/save/validate/export/import/reset
        ├── seed.js                # sample questions & answers (first visit)
        └── utils.js               # ids, dates, clipboard, avatar processing
```

## How Data Storage Works (Privacy)

- All data lives under one versioned LocalStorage key
  (`quoralite-data-v1`) in the visitor's browser: profile, questions,
  answers, likes, bookmarks, reports, recently viewed, theme, and a
  `seedVersion` marker used to merge new seed content (such as the 200
  interview Q&A) into existing data exactly once, without losing
  anything the user created. Seed items deleted after the merge stay
  deleted.
- Data is saved automatically on every change and reloaded on refresh.
- Data is **specific to that browser on that device**. It is not shared
  with other visitors, does not sync, and disappears if the user clears
  site data. A copied question link only opens the question where that
  data exists (same browser, or a browser that imported an exported file).
- The local profile is **not secure authentication** — there is no
  password and no server checking identity. Anyone using the same browser
  can see and edit the profile. Never enter passwords or sensitive
  personal information.
- **Export** (Profile → Export data) downloads a JSON backup.
  **Import** validates the file's shape, strips unknown fields, and —
  after confirmation — replaces the current data (an old backup also
  gains any newer seed content). **Reset** deletes everything locally
  and restores all 208 seeded questions (8 samples + 200 interview Q&A).
- Security: user text is always rendered as text through React's built-in
  escaping (no `dangerouslySetInnerHTML` anywhere), inputs have length
  limits, and imported JSON is schema-validated before use.

## Deploy to GitHub Pages (free)

This project includes a ready-made GitHub Actions workflow
(`.github/workflows/deploy.yml`).

1. Create a new repository on GitHub (e.g. `qa-community-website`).
2. Push this project's code to the repository's `main` branch:
   ```bash
   git init
   git add .
   git commit -m "QuoraLite frontend-only Q&A website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/qa-community-website.git
   git push -u origin main
   ```
3. On GitHub, open the repository → **Settings** → **Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. Open the **Actions** tab and wait for the
   "Deploy to GitHub Pages" workflow to finish (it also runs on every
   future push to `main`).
6. Your site is live at
   `https://<your-username>.github.io/qa-community-website/`.

No configuration change is needed for the repository name: Vite's
`base: './'` and hash-based routing make the site work from any sub-path.

## Deploy to Netlify (free)

- Option A: drag the `dist/` folder (after `npm run build`) onto
  Netlify's "Deploy manually" area.
- Option B: connect the GitHub repository in Netlify with
  build command `npm run build` and publish directory `dist`.
  No redirect rules are needed because routing is hash-based.

## Notes & Limitations

- Because there is no server, each visitor sees their own local copy of
  the community (starting from the same sample questions). This is a
  frontend demo/personal-use design, not a shared multi-user platform.
- LocalStorage is limited to roughly 5 MB per site. The full seeded
  state (208 questions with detailed answers) serialises to roughly
  0.25 MB, and profile pictures are resized before saving, so there is
  plenty of headroom.
