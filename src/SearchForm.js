import React from 'react';

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default function SearchForm({
  keyword,
  location,
  remoteOnly,
  jobType,
  postedWithin,
  minSalary,
  sourceFilter = '',
  minMatch = '',
  sortBy,
  availableJobTypes,
  availableSources = [],
  onKeywordChange,
  onLocationChange,
  onRemoteOnlyChange,
  onJobTypeChange,
  onPostedWithinChange,
  onMinSalaryChange,
  onSourceFilterChange,
  onMinMatchChange,
  onSortByChange,
  onSubmit,
  onClearAll,
  recentSearches,
  onApplyRecentSearch,
  onRemoveRecentSearch,
  onClearRecentSearches,
}) {
  const hasFilters = Boolean(
    keyword.trim() ||
      location.trim() ||
      remoteOnly ||
      jobType ||
      postedWithin ||
      minSalary ||
      sourceFilter ||
      minMatch
  );

  return (
    <section className="search-section" aria-label="Job search">
      <form className="search-bar" onSubmit={onSubmit} role="search">
        <div className="search-field">
          <span className="search-field-icon">
            <SearchIcon />
          </span>
          <input
            id="job-keyword-input"
            type="text"
            className="search-input"
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder="Job title, company, or skill tag"
            aria-label="Job title, company, or skill tag"
          />
          {keyword && (
            <button
              type="button"
              className="field-clear-btn"
              onClick={() => onKeywordChange('')}
              aria-label="Clear keyword"
            >
              <CloseIcon />
            </button>
          )}
        </div>

        <div className="search-divider" aria-hidden="true" />

        <div className="search-field">
          <span className="search-field-icon">
            <LocationIcon />
          </span>
          <input
            id="job-location-input"
            type="text"
            className="search-input"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="City, country, or Remote"
            aria-label="Location"
          />
          {location && (
            <button
              type="button"
              className="field-clear-btn"
              onClick={() => onLocationChange('')}
              aria-label="Clear location"
            >
              <CloseIcon />
            </button>
          )}
        </div>

        <div className="search-actions">
          <button type="submit" className="btn-primary-action">
            Search
          </button>
          {hasFilters && (
            <button type="button" className="btn-text-subtle" onClick={onClearAll}>
              Clear
            </button>
          )}
        </div>
      </form>

      <div className="filter-bar" aria-label="Job filters and sorting">
        <button
          type="button"
          className={`filter-toggle-btn${remoteOnly ? ' is-active' : ''}`}
          aria-pressed={remoteOnly}
          onClick={() => onRemoteOnlyChange(!remoteOnly)}
        >
          Remote only
        </button>

        <div className="filter-select-wrap">
          <label htmlFor="job-type-filter" className="filter-select-label">
            Type
          </label>
          <select
            id="job-type-filter"
            className="filter-select"
            value={jobType}
            onChange={(e) => onJobTypeChange(e.target.value)}
            aria-label="Filter by job type"
          >
            <option value="">All types</option>
            {availableJobTypes.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-select-wrap">
          <label htmlFor="job-posted-filter" className="filter-select-label">
            Posted
          </label>
          <select
            id="job-posted-filter"
            className="filter-select"
            value={postedWithin}
            onChange={(e) => onPostedWithinChange(e.target.value)}
            aria-label="Filter by posting date"
          >
            <option value="">Any time</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>

        <div className="filter-select-wrap">
          <label htmlFor="job-salary-filter" className="filter-select-label">
            Salary
          </label>
          <select
            id="job-salary-filter"
            className="filter-select"
            value={minSalary}
            onChange={(e) => onMinSalaryChange(e.target.value)}
            aria-label="Filter by minimum salary"
          >
            <option value="">Any salary</option>
            <option value="disclosed">Salary listed</option>
            <option value="50000">$50k+ / yr</option>
            <option value="75000">$75k+ / yr</option>
            <option value="100000">$100k+ / yr</option>
            <option value="125000">$125k+ / yr</option>
            <option value="150000">$150k+ / yr</option>
          </select>
        </div>

        {onSourceFilterChange && availableSources.length > 0 && (
          <div className="filter-select-wrap">
            <label htmlFor="job-source-filter" className="filter-select-label">
              Source
            </label>
            <select
              id="job-source-filter"
              className="filter-select"
              value={sourceFilter}
              onChange={(e) => onSourceFilterChange(e.target.value)}
              aria-label="Filter by job feed source"
            >
              <option value="">All sources</option>
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>
        )}

        {onMinMatchChange && (
          <div className="filter-select-wrap">
            <label htmlFor="job-match-filter" className="filter-select-label">
              Match
            </label>
            <select
              id="job-match-filter"
              className="filter-select"
              value={minMatch}
              onChange={(e) => onMinMatchChange(e.target.value)}
              aria-label="Filter by minimum profile match score"
            >
              <option value="">Any match</option>
              <option value="25">25%+ match</option>
              <option value="50">50%+ match</option>
              <option value="75">75%+ match</option>
            </select>
          </div>
        )}

        <div className="filter-select-wrap">
          <label htmlFor="job-sort-select" className="filter-select-label">
            Sort
          </label>
          <select
            id="job-sort-select"
            className="filter-select"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            aria-label="Sort jobs"
          >
            <option value="newest">Newest first</option>
            <option value="match-desc">Best match</option>
            <option value="oldest">Oldest first</option>
            <option value="salary-desc">Highest salary</option>
            <option value="company">Company (A–Z)</option>
          </select>
        </div>

        {recentSearches.length > 0 && (
          <div className="recent-searches-inline" aria-label="Recent searches">
            <span className="recent-label">Recent:</span>
            <div className="recent-list">
              {recentSearches.map((item) => {
                const label =
                  item.keyword && item.location
                    ? `${item.keyword} · ${item.location}`
                    : item.keyword || item.location;

                return (
                  <div className="recent-item" key={item.id}>
                    <button
                      type="button"
                      className="recent-apply-btn"
                      onClick={() => onApplyRecentSearch(item)}
                    >
                      {label}
                    </button>
                    <button
                      type="button"
                      className="recent-remove-btn"
                      onClick={() => onRemoveRecentSearch(item.id)}
                      aria-label={`Remove recent search ${label}`}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="recent-clear-all"
              onClick={onClearRecentSearches}
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
