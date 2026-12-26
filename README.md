# GitHub Jobs

An installable React PWA job board for discovering engineering and remote roles from live public feeds, matching them against your profile skills, visualizing compensation and pipeline insights, tracking applications, and preparing tailored cover letters and interview answers offline or online.

**Live App:** [https://github-jobs-1051407152481.europe-west2.run.app/](https://github-jobs-1051407152481.europe-west2.run.app/)

## Screenshots

### Job Feed & Search
![Job Feed and Search](docs/screenshots/jobs-feed.jpg)

### Set Job Alert Modal
![Set Job Alert Modal](docs/screenshots/job-alert-modal.jpg)

### Alerts Management & Match Banner
![Alerts Tab](docs/screenshots/alerts-tab.jpg)

## Navigation & Tabs

- **All Jobs**: Search, filter, sort, match-score, and curate live roles from public feeds.
- **Saved**: Manage bookmarked and manual applications in either **List** or **Kanban Board** view, edit job details, track statuses/follow-ups/notes, and view linked cover letters.
- **Alerts**: Configure browser-saved job alerts with optional push notifications and manage active or paused checks.
- **Insights**: Explore interactive Recharts analytics for salary distribution, top skills, work models, feed sources, and your application pipeline funnel.
- **Profile**: Upload your resume, build your career profile, draft tone-adjusted cover letters linked to tracked jobs, and practice role-tailored cat-tech interview questions.

## Features

- **Live Job Feeds & Offline Caching**: Combines live listings from [Arbeitnow](https://www.arbeitnow.com/api/job-board-api), [Remotive](https://remotive.com/api/remote-jobs), and [Jobicy](https://jobicy.com/api/v2/remote-jobs?count=50), with service worker caching and a `localStorage` feed snapshot fallback when offline.
- **Search, Filters, Sorting & Shareable URLs**: Filter instantly by keyword, skill tag, company, location, `Remote only`, job type (`Full Time`, `Part Time`, `Contract`, etc.), posting window (`Last 24 hours`, `Last 7 days`, `Last 30 days`), and minimum annual compensation (`Disclosed only`, `$50k+`, `$80k+`, `$100k+`, `$120k+`, `$150k+`). Sort by **Newest first**, **Oldest first**, **Highest salary**, **Best match**, or **Company (A–Z)**. Active filters, sort order, and current tab stay synced in the URL query string for shareable links.
- **Smart Job Matching**: Add your target role and skills in the **Profile** tab to see `% match` scores directly on job cards (with matched-skill tooltips) and sort your feed by **Best match**.
- **Interactive Analytics (`Insights` & Salary Chart)**: Powered by Recharts, includes a collapsible salary range distribution chart on the job feed and a dedicated **Insights** tab with KPI cards, clickable salary brackets, top in-demand skills (click to filter All Jobs), remote vs. on-site donut chart, feed source breakdown, and a clickable application funnel linking straight to filtered Saved stages.
- **Application Tracker, Kanban Board & Edit Modal**: Switch between **List** and **Kanban Board** layouts (with drag-and-drop and accessible stage selectors) in the **Saved** tab. Add external roles manually via **Add job**, update saved or manual listing details anytime with **Edit details** (preserving notes, status, and saved cover letters), and track stages (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`), applied dates, follow-up reminders (overdue/due-today indicators), and auto-saving private notes.
- **Profile Builder & Resume Preview Card**: Drag-and-drop resume upload (`.pdf`, `.doc`, `.docx`, `.txt`, `.md` up to 5 MB with in-session PDF preview/download and stored text preview for `.txt`/`.md`), structured career fields, completion percentage, printable card styling, and `Copy text`.
- **Cover Letter Generator (4 Tones & Save to Tracker)**: Click **Draft letter** / **Open letter** on any job card—or select a role inside **Profile**—to generate a tailored draft highlighting overlapping skills in **Professional**, **Enthusiastic**, **Concise**, or **Casual Cat** tone. Edit freely, copy, download `.txt`, and click **Save to tracker** / **Update saved letter** to link the draft directly to that tracked job (auto-saving the job if needed).
- **Cat-Tech Interview Question Generator**: Practice tailored technical, system design, and behavioral cat-tech interview questions based on your profile role and skills, complete with role override, category filters, shuffle, coaching tips, practiced tracking, and one-click copy.
- **Smart Feed Curation & Recent Searches**: Click any company name or skill tag to filter, hide roles you want to skip (with undo, `Show hidden`, and `Restore all`), toggle **Comfortable** vs. **Compact** card density, and reuse up to 6 recent searches.
- **Job Alerts & Notifications**: Create alerts via **Set Job Alert** (pre-filled from your active search with live match preview), choose a check cadence (`Instant`, `Daily`, or `Weekly`), optionally enable browser push notifications, and review new-match banners on load or refresh.
- **CSV Export & JSON Backups**: Export tracked applications to CSV (with formula-injection protection) and export/import full **v3 JSON backups** from the **Profile**, **Saved**, **Alerts**, or footer controls—capturing your career profile, resume metadata/text, tracked jobs & notes, all generated and saved cover letters (including tone and timestamp), alerts, recent searches, hidden jobs, and UI preferences.
- **PWA Install Support & Themes**: Includes a Web App Manifest, 192px/512px/maskable/Apple touch PNG icons, service worker (`v2`), offline status banner, in-app **Install app** button (with iOS Safari steps), and Light/Dark theme toggle with pre-paint persistence.

> **Note:** Bookmarks, manual entries, cover letters, tracking notes, hidden jobs, recent searches, alerts, profile details, theme, and density preferences are stored locally in your browser (`localStorage`). Optional email addresses saved on alerts are not emailed automatically because no mail server is configured in this client-only app.

## Getting Started

### Prerequisites

- Node.js (v16+ or v22+ supported via `--openssl-legacy-provider` in npm scripts)
- npm

### Install & Run

```bash
npm install
npm run dev
```

The app runs on [http://localhost:3000](http://localhost:3000).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the development server on port `3000` (`0.0.0.0`). |
| `npm start` | Alias for starting the development server on port `3000`. |
| `npm run build` | Creates a production build in the `build/` folder. |
| `npm test` | Launches the Jest test runner in watch mode. |

## Project Structure

```text
├── docs/screenshots/                 # README preview screenshots
├── public/                           # HTML template, manifest, service worker, PWA icons
│   ├── apple-touch-icon.png          # 180x180 iOS Safari touch icon
│   ├── manifest.json                 # Web App Manifest
│   ├── pwa-192x192.png               # Standard 192x192 icon
│   ├── pwa-512x512.png               # Standard 512x512 icon
│   ├── pwa-maskable-512x512.png      # Maskable 512x512 icon with safe zone padding
│   └── sw.js                         # Service worker for offline & feed caching (v2)
└── src/
    ├── AddJobModal.js                # Add/Edit modal for manual and saved job details
    ├── App.js                        # Main layout, tabs, URL sync, filtering, match scoring, backups
    ├── CoverLetterGenerator.js       # 4-tone cover letter editor linked to Saved tracker
    ├── InsightsView.js               # Recharts KPI & analytics dashboard tab
    ├── InterviewQuestionGenerator.js # Tailored cat-tech interview question prep tool
    ├── Job.js                        # Job card with match score, Draft letter, edit, hide, and tracker
    ├── JobAlertModal.js              # Set Job Alert subscription modal dialog
    ├── PWAInstallButton.js           # In-app PWA install prompt & iOS Safari guide
    ├── ProfileBuilder.js             # Resume upload, preview card, career details, and prep tools
    ├── SalaryDistributionChart.js    # Recharts salary distribution bar chart
    ├── SavedKanbanBoard.js           # Drag-and-drop Kanban board for Saved applications
    ├── SearchForm.js                 # Keyword, location, remote, type, posted, salary, and sort bar
    ├── coverLetterUtils.js           # Skill matching, computeJobMatch, and 4-tone letter generator
    ├── interviewQuestionUtils.js     # Role- and skill-aware cat-tech interview question builder
    ├── jobUtils.js                   # Safe HTML parsing, salary normalization, charts, follow-ups, CSV
    ├── serviceWorkerRegistration.js  # Safe service worker registration
    ├── useFetchJobs.js               # Arbeitnow, Remotive & Jobicy fetching with offline fallback
    ├── useLocalStorage.js            # Safe localStorage persistence hook
    ├── useOnlineStatus.js            # Online/offline connectivity status hook
    ├── usePWAInstall.js              # Chromium beforeinstallprompt & iOS standalone hook
    ├── index.css                     # Light/dark semantic tokens, layout, charts, Kanban, print CSS
    └── index.js                      # React entry point
```

## Tech Stack

- **React 17** (Create React App / `react-scripts` 4)
- **Recharts** for interactive salary, skills, source, work-model, and funnel visualizations
- **Axios** for live API requests
- **Bootstrap 4.6** utility classes + custom CSS tokens (`Plus Jakarta Sans` & `DM Sans`)
- **Arbeitnow, Remotive & Jobicy** public job APIs
- **Service Worker & Web App Manifest** for PWA installability and offline support
