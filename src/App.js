import React, { useMemo, useState, useEffect, useCallback } from 'react';
import useFetchJobs from './useFetchJobs';
import useLocalStorage from './useLocalStorage';
import SearchForm from './SearchForm';
import Job from './Job';
import JobAlertModal from './JobAlertModal';

const PAGE_SIZE = 20;
const MAX_RECENT_SEARCHES = 6;

const FREQUENCY_LABELS = {
  instant: 'Instant checks',
  daily: 'Daily checks',
  weekly: 'Weekly checks',
};

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function jobMatchesCriteria(job, keywordText, locationText) {
  const kw = (keywordText || '').trim().toLowerCase();
  const loc = (locationText || '').trim().toLowerCase();

  const matchesKeyword =
    !kw ||
    [job.title, job.company, job.type, job.excerpt, ...(job.tags || [])]
      .join(' ')
      .toLowerCase()
      .includes(kw);

  const matchesLocation =
    !loc ||
    job.location.toLowerCase().includes(loc) ||
    (loc === 'remote' && job.remote);

  return matchesKeyword && matchesLocation;
}

function formatAlertLabel(alert) {
  if (alert.keyword && alert.location) {
    return `${alert.keyword} · ${alert.location}`;
  }
  return alert.keyword || alert.location || 'All jobs';
}

function SkeletonList() {
  return (
    <div className="jobs-list" aria-busy="true" aria-label="Loading jobs">
      {[0, 1, 2, 3].map((item) => (
        <div className="skeleton-card" key={item}>
          <div className="d-flex align-items-center mb-3" style={{ gap: 14 }}>
            <div className="skeleton-line" style={{ width: 44, height: 44, borderRadius: 10 }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton-line mb-2" style={{ width: '55%', height: 18 }} />
              <div className="skeleton-line" style={{ width: '28%', height: 13 }} />
            </div>
          </div>
          <div className="skeleton-line mb-3" style={{ width: '42%', height: 12 }} />
          <div className="skeleton-line mb-2" style={{ width: '92%', height: 13 }} />
          <div className="skeleton-line" style={{ width: '74%', height: 13 }} />
        </div>
      ))}
    </div>
  );
}

function App() {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [view, setView] = useState('all'); // 'all' | 'saved' | 'alerts'
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertNotice, setAlertNotice] = useState(null);

  const [savedJobs, setSavedJobs] = useLocalStorage('github_jobs_bookmarks_v1', []);
  const [recentSearches, setRecentSearches] = useLocalStorage('github_jobs_recent_searches_v1', []);
  const [alerts, setAlerts] = useLocalStorage('github_jobs_alerts_v1', []);

  const { jobs, loading, error, sources, refetch } = useFetchJobs();

  const savedIds = useMemo(() => new Set(savedJobs.map((j) => j.id)), [savedJobs]);

  const countMatchingLiveJobs = useCallback(
    (kw, loc) => jobs.filter((job) => jobMatchesCriteria(job, kw, loc)).length,
    [jobs]
  );

  // Check active alerts whenever live jobs finish loading or refreshing
  useEffect(() => {
    if (loading || error || jobs.length === 0 || alerts.length === 0) return;

    const discovered = [];
    let shouldUpdateAlerts = false;

    const nextAlerts = alerts.map((alert) => {
      if (!alert.active) return alert;

      const seenSet = new Set(alert.seenJobIds || []);
      const matchingJobs = jobs.filter((job) =>
        jobMatchesCriteria(job, alert.keyword, alert.location)
      );
      const brandNew = matchingJobs.filter((job) => !seenSet.has(job.id));

      if (brandNew.length > 0) {
        shouldUpdateAlerts = true;
        discovered.push({ alert, count: brandNew.length });

        if (
          alert.browserNotify &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`GitHub Jobs: ${brandNew.length} new match${brandNew.length === 1 ? '' : 'es'}`, {
              body: `Alert "${formatAlertLabel(alert)}" found ${brandNew.length} new role${
                brandNew.length === 1 ? '' : 's'
              }.`,
            });
          } catch {
            // Ignore notification errors in restricted iframes
          }
        }

        return {
          ...alert,
          seenJobIds: Array.from(new Set([...Array.from(seenSet), ...matchingJobs.map((j) => j.id)])),
          lastCheckedAt: Date.now(),
        };
      }

      return alert;
    });

    if (shouldUpdateAlerts) {
      setAlerts(nextAlerts);
      const totalNew = discovered.reduce((sum, entry) => sum + entry.count, 0);
      setAlertNotice({
        totalNew,
        firstAlert: discovered[0].alert,
        label:
          discovered.length === 1
            ? formatAlertLabel(discovered[0].alert)
            : `${discovered.length} alerts`,
      });
    }
    // Intentionally react to fresh live job batches only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, loading, error]);

  const handleToggleSave = (job) => {
    setSavedJobs((prev) => {
      if (prev.some((item) => item.id === job.id)) {
        return prev.filter((item) => item.id !== job.id);
      }
      return [{ ...job, savedAt: Date.now() }, ...prev];
    });
  };

  const handleCreateAlert = ({ keyword: kw, location: loc, email, frequency, browserNotify }) => {
    const initialMatches = jobs
      .filter((job) => jobMatchesCriteria(job, kw, loc))
      .map((job) => job.id);

    const newAlert = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      keyword: kw,
      location: loc,
      email,
      frequency,
      browserNotify,
      active: true,
      createdAt: Date.now(),
      lastCheckedAt: Date.now(),
      seenJobIds: initialMatches,
    };

    setAlerts((prev) => [newAlert, ...prev]);
    return newAlert;
  };

  const handleToggleAlertActive = (id) => {
    setAlerts((prev) =>
      prev.map((alert) => (alert.id === id ? { ...alert, active: !alert.active } : alert))
    );
  };

  const handleDeleteAlert = (id) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  };

  const handleViewAlertMatches = (alert) => {
    setKeyword(alert.keyword || '');
    setLocation(alert.location || '');
    setVisibleCount(PAGE_SIZE);
    setView('all');
    setAlertNotice(null);
  };

  const saveRecentSearch = (kw, loc) => {
    const cleanKw = kw.trim();
    const cleanLoc = loc.trim();
    if (!cleanKw && !cleanLoc) return;

    const normalizedKey = `${cleanKw.toLowerCase()}__${cleanLoc.toLowerCase()}`;
    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (item) => `${item.keyword.toLowerCase()}__${item.location.toLowerCase()}` !== normalizedKey
      );
      return [
        { id: normalizedKey, keyword: cleanKw, location: cleanLoc, timestamp: Date.now() },
        ...filtered,
      ].slice(0, MAX_RECENT_SEARCHES);
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    saveRecentSearch(keyword, location);
    setVisibleCount(PAGE_SIZE);
    if (view === 'alerts') {
      setView('all');
    }
  };

  const handleKeywordChange = (value) => {
    setKeyword(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleLocationChange = (value) => {
    setLocation(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleClearFilters = () => {
    setKeyword('');
    setLocation('');
    setVisibleCount(PAGE_SIZE);
  };

  const handleApplyRecentSearch = (item) => {
    setKeyword(item.keyword);
    setLocation(item.location);
    setVisibleCount(PAGE_SIZE);
    setView('all');
    saveRecentSearch(item.keyword, item.location);
  };

  const handleRemoveRecentSearch = (id) => {
    setRecentSearches((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearRecentSearches = () => {
    setRecentSearches([]);
  };

  const handleBrandClick = () => {
    setView('all');
    setKeyword('');
    setLocation('');
    setVisibleCount(PAGE_SIZE);
  };

  const activeSourceList = view === 'saved' ? savedJobs : jobs;

  const filteredJobs = useMemo(() => {
    return activeSourceList.filter((job) => jobMatchesCriteria(job, keyword, location));
  }, [activeSourceList, keyword, location]);

  const displayedJobs = filteredJobs.slice(0, visibleCount);
  const hasMore = filteredJobs.length > displayedJobs.length;
  const hasActiveFilters = Boolean(keyword.trim() || location.trim());
  const sourceLabel = sources.length > 0 ? `Live from ${sources.join(' & ')}` : '';

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <button type="button" className="brand-mark" onClick={handleBrandClick}>
            GitHub Jobs
          </button>

          <nav className="top-nav" aria-label="Primary">
            <button
              type="button"
              className={`nav-tab${view === 'all' ? ' is-active' : ''}`}
              onClick={() => {
                setView('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              All Jobs
            </button>
            <button
              type="button"
              className={`nav-tab${view === 'saved' ? ' is-active' : ''}`}
              onClick={() => {
                setView('saved');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              Saved ({savedJobs.length})
            </button>
            <button
              type="button"
              className={`nav-tab${view === 'alerts' ? ' is-active' : ''}`}
              onClick={() => setView('alerts')}
            >
              Alerts ({alerts.length})
            </button>
          </nav>

          <div className="top-bar-action">
            <button
              type="button"
              className="btn-header-alert"
              onClick={() => setAlertModalOpen(true)}
            >
              <BellIcon />
              <span>Set Job Alert</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="hero-header">
          <h1 className="hero-title">
            {view === 'saved'
              ? 'Your saved jobs'
              : view === 'alerts'
              ? 'Your job alerts'
              : 'Find your next engineering and remote role'}
          </h1>
          <p className="hero-subtitle">
            {view === 'saved'
              ? savedJobs.length === 0
                ? 'Bookmark roles while browsing to keep them handy in your browser.'
                : `${savedJobs.length} bookmarked ${savedJobs.length === 1 ? 'role' : 'roles'} saved in this browser.`
              : view === 'alerts'
              ? alerts.length === 0
                ? 'Create an alert to track new roles that match your target keyword or location.'
                : `${alerts.filter((a) => a.active).length} active ${
                    alerts.filter((a) => a.active).length === 1 ? 'alert' : 'alerts'
                  } checking live listings in this browser.`
              : loading
              ? 'Fetching live job listings...'
              : `${jobs.length} live ${jobs.length === 1 ? 'role' : 'roles'} ready to search by keyword and location.`}
          </p>
        </div>

        {alertNotice && (
          <div className="alert-banner" role="status">
            <div className="alert-banner-text">
              <strong>
                {alertNotice.totalNew} new matching {alertNotice.totalNew === 1 ? 'job' : 'jobs'}
              </strong>{' '}
              discovered for {alertNotice.label}.
            </div>
            <div className="alert-banner-actions">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => handleViewAlertMatches(alertNotice.firstAlert)}
              >
                View matches
              </button>
              <button
                type="button"
                className="btn-text-subtle"
                onClick={() => setAlertNotice(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {view !== 'alerts' && (
          <SearchForm
            keyword={keyword}
            location={location}
            onKeywordChange={handleKeywordChange}
            onLocationChange={handleLocationChange}
            onSubmit={handleSearchSubmit}
            onClearAll={handleClearFilters}
            recentSearches={recentSearches}
            onApplyRecentSearch={handleApplyRecentSearch}
            onRemoveRecentSearch={handleRemoveRecentSearch}
            onClearRecentSearches={handleClearRecentSearches}
          />
        )}

        {view === 'alerts' && (
          <>
            <div className="results-toolbar">
              <div className="results-count">
                {alerts.length === 0
                  ? 'No alerts configured'
                  : `${alerts.length} saved ${alerts.length === 1 ? 'alert' : 'alerts'}`}
              </div>
              <button
                type="button"
                className="btn-refresh"
                onClick={refetch}
                disabled={loading}
              >
                <RefreshIcon />
                <span>{loading ? 'Checking...' : 'Check live feeds'}</span>
              </button>
            </div>

            {alerts.length === 0 ? (
              <div className="state-panel">
                <h2 className="state-title">No job alerts yet</h2>
                <p className="state-description">
                  Set an alert with your preferred keyword or location to get notified when new matching jobs are discovered.
                </p>
                <button
                  type="button"
                  className="btn-primary-action"
                  onClick={() => setAlertModalOpen(true)}
                >
                  Set Job Alert
                </button>
              </div>
            ) : (
              <div className="alerts-list">
                {alerts.map((alert) => {
                  const matchCount = countMatchingLiveJobs(alert.keyword, alert.location);
                  return (
                    <article className="alert-item-card" key={alert.id}>
                      <div className="alert-item-main">
                        <h2 className="alert-item-title">{formatAlertLabel(alert)}</h2>
                        <div className="job-meta">
                          <span>{alert.active ? 'Active' : 'Paused'}</span>
                          <span className="meta-dot" aria-hidden="true">·</span>
                          <span>{FREQUENCY_LABELS[alert.frequency] || 'Daily checks'}</span>
                          <span className="meta-dot" aria-hidden="true">·</span>
                          <span>
                            {matchCount} live {matchCount === 1 ? 'match' : 'matches'}
                          </span>
                          {alert.email && (
                            <>
                              <span className="meta-dot" aria-hidden="true">·</span>
                              <span>{alert.email}</span>
                            </>
                          )}
                          {alert.browserNotify && (
                            <>
                              <span className="meta-dot" aria-hidden="true">·</span>
                              <span>Browser push on</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="alert-item-actions">
                        <button
                          type="button"
                          className="btn-secondary-action"
                          onClick={() => handleViewAlertMatches(alert)}
                        >
                          View matches
                        </button>
                        <button
                          type="button"
                          className="btn-refresh"
                          onClick={() => handleToggleAlertActive(alert.id)}
                        >
                          {alert.active ? 'Pause' : 'Resume'}
                        </button>
                        <button
                          type="button"
                          className="btn-text-danger"
                          onClick={() => handleDeleteAlert(alert.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {view === 'all' && loading && <SkeletonList />}

        {view === 'all' && !loading && error && (
          <div className="state-panel" role="alert">
            <div className="state-error-label">Connection issue</div>
            <h2 className="state-title">Could not load jobs right now</h2>
            <p className="state-description">{error}</p>
            <button type="button" className="btn-primary-action" onClick={refetch}>
              Try again
            </button>
          </div>
        )}

        {((view === 'all' && !loading && !error) || view === 'saved') && (
          <>
            <div className="results-toolbar">
              <div className="results-toolbar-left">
                <div className="results-count">
                  {filteredJobs.length === 0
                    ? 'No matching roles'
                    : `Showing ${displayedJobs.length} of ${filteredJobs.length} ${
                        filteredJobs.length === 1 ? 'role' : 'roles'
                      }`}
                </div>
                {view === 'all' && sourceLabel && (
                  <span className="results-source-note">{sourceLabel}</span>
                )}
              </div>

              <div className="results-toolbar-actions">
                {view === 'all' && hasActiveFilters && (
                  <button
                    type="button"
                    className="btn-inline-alert"
                    onClick={() => setAlertModalOpen(true)}
                  >
                    <BellIcon />
                    <span>Alert me for this search</span>
                  </button>
                )}
                {view === 'all' && (
                  <button
                    type="button"
                    className="btn-refresh"
                    onClick={refetch}
                    disabled={loading}
                  >
                    <RefreshIcon />
                    <span>{loading ? 'Loading...' : 'Refresh'}</span>
                  </button>
                )}
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="state-panel">
                <h2 className="state-title">
                  {view === 'saved' && !hasActiveFilters
                    ? 'No saved jobs yet'
                    : 'No jobs match your search'}
                </h2>
                <p className="state-description">
                  {view === 'saved' && !hasActiveFilters
                    ? 'Click Save on any listing to bookmark it here for later review.'
                    : 'Try broadening your keyword or set a job alert to watch for new matches.'}
                </p>
                <div className="state-panel-actions">
                  {view === 'saved' && !hasActiveFilters ? (
                    <button
                      type="button"
                      className="btn-primary-action"
                      onClick={() => setView('all')}
                    >
                      Browse all jobs
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-secondary-action"
                        onClick={handleClearFilters}
                      >
                        Clear filters
                      </button>
                      <button
                        type="button"
                        className="btn-primary-action"
                        onClick={() => setAlertModalOpen(true)}
                      >
                        Set Job Alert
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="jobs-list">
                  {displayedJobs.map((job) => (
                    <Job
                      key={job.id}
                      job={job}
                      isSaved={savedIds.has(job.id)}
                      onToggleSave={handleToggleSave}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="load-more-wrap">
                    <button
                      type="button"
                      className="btn-load-more"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    >
                      Show more jobs
                    </button>
                    <span className="load-more-meta">
                      {filteredJobs.length - displayedJobs.length} more available
                    </span>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>GitHub Jobs</span>
          <span>Live listings from Arbeitnow and Remotive · Bookmarks and alerts stored in your browser</span>
        </div>
      </footer>

      <JobAlertModal
        isOpen={alertModalOpen}
        initialKeyword={keyword}
        initialLocation={location}
        matchingCount={countMatchingLiveJobs(keyword, location)}
        onCountMatches={countMatchingLiveJobs}
        onClose={() => setAlertModalOpen(false)}
        onCreateAlert={handleCreateAlert}
      />
    </div>
  );
}

export default App;
