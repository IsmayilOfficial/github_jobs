# GitHub Jobs

A modern React job board for discovering engineering and remote roles from live public feeds, searching by keyword and location, bookmarking favorites, and tracking new matches with browser-saved job alerts.

## Screenshots

### Job Feed & Search
![Job Feed and Search](docs/screenshots/jobs-feed.jpg)

### Set Job Alert Modal
![Set Job Alert Modal](docs/screenshots/job-alert-modal.jpg)

### Alerts Management & Match Banner
![Alerts Tab](docs/screenshots/alerts-tab.jpg)

## Features

- **Live Job Feeds**: Combines live listings from [Arbeitnow](https://www.arbeitnow.com/api/job-board-api) and [Remotive](https://remotive.com/api/remote-jobs), replacing the retired GitHub Jobs API, with graceful fallback if either feed is unavailable.
- **Keyword & Location Search**: Filter jobs instantaneously by title, company, tag, description excerpt, city, country, or `Remote`.
- **Recent Searches**: Saves up to 6 recent searches in browser storage so you can re-apply or remove past queries in one click.
- **Saved Bookmarks**: Save and manage favorite listings in a dedicated **Saved** tab persisted in `localStorage`.
- **Job Alerts & Notifications**: Create alerts via the **Set Job Alert** modal (pre-filled from your active search with a live match preview), choose a check preference (`Instant`, `Daily`, or `Weekly`), optionally enable browser push notifications, and manage/pause/delete alerts in the **Alerts** tab. Newly discovered matches on load or refresh trigger an in-app banner.
- **Clean, Accessible Job Cards**: Displays unboxed metadata, resilient company avatar/monogram fallbacks, expandable plain-text job descriptions (parsed safely via `DOMParser`), and direct external apply links.

> **Note:** Bookmarks, recent searches, and job alerts are stored locally in your browser (`localStorage`). Optional email addresses saved on alerts are not emailed automatically because no mail server is configured in this client-only app.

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
├── docs/screenshots/       # README preview screenshots
├── public/                 # HTML template, manifest, icons
└── src/
    ├── App.js              # Main layout, tabs, filtering, and alert matching
    ├── Job.js              # Job card with bookmark toggle and expandable details
    ├── JobAlertModal.js    # Set Job Alert subscription modal dialog
    ├── SearchForm.js       # Keyword, location, and recent searches bar
    ├── jobUtils.js         # Safe HTML text extraction, URL validation, formatting
    ├── useFetchJobs.js     # Fetches and normalizes live Arbeitnow & Remotive feeds
    ├── useLocalStorage.js  # Safe localStorage persistence hook
    ├── index.css           # Design tokens, layout, cards, modal, and responsive styles
    └── index.js            # React entry point
```

## Tech Stack

- **React 17** (Create React App / `react-scripts` 4)
- **Axios** for API requests
- **Bootstrap 4.6** utility classes + custom CSS tokens (`Plus Jakarta Sans` & `DM Sans`)
- **Arbeitnow & Remotive** public job APIs
