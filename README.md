# GitHub Jobs

An installable React PWA job board for discovering engineering and remote roles from live public feeds, curating your feed, tracking applications, and managing browser-saved job alerts offline or online.

**Live App:** [https://github-jobs-1051407152481.europe-west2.run.app/](https://github-jobs-1051407152481.europe-west2.run.app/)

## Screenshots

### Job Feed & Search
![Job Feed and Search](docs/screenshots/jobs-feed.jpg)

### Set Job Alert Modal
![Set Job Alert Modal](docs/screenshots/job-alert-modal.jpg)

### Alerts Management & Match Banner
![Alerts Tab](docs/screenshots/alerts-tab.jpg)

## Features

- **Live Job Feeds & Offline Caching**: Combines live listings from [Arbeitnow](https://www.arbeitnow.com/api/job-board-api) and [Remotive](https://remotive.com/api/remote-jobs), with service worker caching and a `localStorage` feed snapshot fallback when offline.
- **Search, Filters & Sorting**: Filter instantly by keyword, skill tag, company, location, `Remote only`, job type (`Full Time`, `Part Time`, `Contract`, etc.), and posting window (`Last 24 hours`, `Last 7 days`, `Last 30 days`). Sort by **Newest first**, **Oldest first**, or **Company (A–Z)**.
- **Smart Feed Curation**: Click any company name or skill tag on a job card to filter quickly, hide jobs you want to skip (with undo, `Show hidden`, and `Restore all` controls), and switch between **Comfortable** and **Compact** card density.
- **Recent Searches**: Saves up to 6 recent searches in browser storage for one-click re-application or removal.
- **Application Tracker & Manual Job Entry**: Bookmark roles from the feed—or add external roles via the **Add job** modal—in the **Saved** tab. Track status (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`), applied dates, follow-up reminder dates (with overdue/due-today indicators), and auto-saving private notes.
- **Job Alerts & Notifications**: Create alerts via the **Set Job Alert** modal (pre-filled from your active search with a live match preview), choose a check preference (`Instant`, `Daily`, or `Weekly`), optionally enable browser push notifications, and manage/pause/delete alerts in the **Alerts** tab. Newly discovered matches on load or refresh trigger an in-app banner.
- **Share Links, CSV Export & JSON Backups**: Copy share links directly from any job card, export tracked applications to CSV (with spreadsheet formula-injection protection), and export/import full JSON backups (saved jobs, notes, alerts, recent searches, hidden jobs, theme, and density).
- **PWA Install Support**: Ships with a Web App Manifest, 192px/512px/maskable/Apple touch PNG icons, service worker, offline status banner, and an in-app **Install app** button (including iOS Safari instructions).
- **Light & Dark Themes**: Toggle between light and dark themes from the header with system preference detection and pre-paint persistence.
- **Clean, Accessible Job Cards**: Unboxed metadata, resilient company avatar/monogram fallbacks, expandable plain-text job descriptions (parsed safely via `DOMParser`), and direct external apply links.

> **Note:** Bookmarks, manual entries, tracking notes, hidden jobs, recent searches, alerts, theme, and density preferences are stored locally in your browser (`localStorage`). Optional email addresses saved on alerts are not emailed automatically because no mail server is configured in this client-only app.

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
├── docs/screenshots/               # README preview screenshots
├── public/                         # HTML template, manifest, service worker, PWA icons
│   ├── apple-touch-icon.png        # 180x180 iOS Safari touch icon
│   ├── manifest.json               # Web App Manifest
│   ├── pwa-192x192.png             # Standard 192x192 icon
│   ├── pwa-512x512.png             # Standard 512x512 icon
│   ├── pwa-maskable-512x512.png    # Maskable 512x512 icon with safe zone padding
│   └── sw.js                       # Service worker for offline caching
└── src/
    ├── AddJobModal.js              # Manual external job entry modal for Saved tracker
    ├── App.js                      # Main layout, tabs, filtering, sorting, backup, and alerts
    ├── Job.js                      # Job card with tags, company filter, hide/save/share, and tracker
    ├── JobAlertModal.js            # Set Job Alert subscription modal dialog
    ├── PWAInstallButton.js         # In-app PWA install prompt & iOS Safari guide
    ├── SearchForm.js               # Keyword, location, remote, type, posted, sort, and recent searches
    ├── jobUtils.js                 # Safe HTML extraction, URL checks, follow-ups, and CSV builder
    ├── serviceWorkerRegistration.js# Safe service worker registration
    ├── useFetchJobs.js             # Arbeitnow & Remotive fetching with localStorage offline fallback
    ├── useLocalStorage.js          # Safe localStorage persistence hook
    ├── useOnlineStatus.js          # Online/offline connectivity status hook
    ├── usePWAInstall.js            # Chromium beforeinstallprompt & iOS standalone hook
    ├── index.css                   # Light/dark semantic tokens, layout, cards, modals, and compact mode
    └── index.js                    # React entry point
```

## Tech Stack

- **React 17** (Create React App / `react-scripts` 4)
- **Axios** for API requests
- **Bootstrap 4.6** utility classes + custom CSS tokens (`Plus Jakarta Sans` & `DM Sans`)
- **Arbeitnow & Remotive** public job APIs
- **Service Worker & Web App Manifest** for PWA installability and offline support
