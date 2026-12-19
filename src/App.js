import React, { useMemo, useState } from 'react';
import useFetchJobs from './useFetchJobs';
import useLocalStorage from './useLocalStorage';
import SearchForm from './SearchForm';
import Job from './Job';

const PAGE_SIZE = 20;
const MAX_RECENT_SEARCHES = 6;

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  );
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
  const [view, setView] = useState('all'); // 'all' | 'saved'
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [savedJobs, setSavedJobs] = useLocalStorage('github_jobs_bookmarks_v1', []);
  const [recentSearches, setRecentSearches] = useLocalStorage('github_jobs_recent_searches_v1', []);

  const { jobs, loading, error, sources, refetch } = useFetchJobs();

  const savedIds = useMemo(() => new Set(savedJobs.map((j) => j.id)), [savedJobs]);

  const handleToggleSave = (job) => {
    setSavedJobs((prev) => {
      if (prev.some((item) => item.id === job.id)) {
        return prev.filter((item) => item.id !== job.id);
      }
      return [{ ...job, savedAt: Date.now() }, ...prev];
    });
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
    const kw = keyword.trim().toLowerCase();
    const loc = location.trim().toLowerCase();

    return activeSourceList.filter((job) => {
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
    });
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
          </nav>

          <div className="top-bar-action">
            <button
              type="button"
              className="btn-refresh"
              onClick={refetch}
              disabled={loading}
            >
              <RefreshIcon />
              <span>{loading ? 'Loading...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="hero-header">
          <h1 className="hero-title">
            {view === 'saved' ? 'Your saved jobs' : 'Find your next engineering and remote role'}
          </h1>
          <p className="hero-subtitle">
            {view === 'saved'
              ? savedJobs.length === 0
                ? 'Bookmark roles while browsing to keep them handy in your browser.'
                : `${savedJobs.length} bookmarked ${savedJobs.length === 1 ? 'role' : 'roles'} saved in this browser.`
              : loading
              ? 'Fetching live job listings...'
              : `${jobs.length} live ${jobs.length === 1 ? 'role' : 'roles'} ready to search by keyword and location.`}
          </p>
        </div>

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
              <div className="results-count">
                {filteredJobs.length === 0
                  ? 'No matching roles'
                  : `Showing ${displayedJobs.length} of ${filteredJobs.length} ${
                      filteredJobs.length === 1 ? 'role' : 'roles'
                    }`}
              </div>
              {view === 'all' && sourceLabel && (
                <div className="results-source-note">{sourceLabel}</div>
              )}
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
                    : 'Try broadening your keyword or clearing the location filter.'}
                </p>
                {view === 'saved' && !hasActiveFilters ? (
                  <button
                    type="button"
                    className="btn-primary-action"
                    onClick={() => setView('all')}
                  >
                    Browse all jobs
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary-action"
                    onClick={handleClearFilters}
                  >
                    Clear filters
                  </button>
                )}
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
          <span>Live listings from Arbeitnow and Remotive · Bookmarks stored in your browser</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
