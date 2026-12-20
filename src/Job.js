import React, { useState } from 'react';
import {
  formatRelativeDate,
  getCompanyInitials,
  JOB_STATUSES,
  getStatusLabel,
} from './jobUtils';

function BookmarkIcon({ filled }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

export default function Job({
  job,
  isSaved,
  onToggleSave,
  showTracker = false,
  onUpdateTracking,
}) {
  const [expanded, setExpanded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const initials = getCompanyInitials(job.company);
  const dateLabel = formatRelativeDate(job.createdAt);
  const showLogo = Boolean(job.logo) && !logoFailed;

  const statusValue = job.status || 'saved';
  const appliedDateValue = job.appliedDate || '';
  const notesValue = job.notes || '';

  const metaParts = [
    job.location,
    job.type,
    job.salary,
    dateLabel,
    job.source,
    isSaved && !showTracker && statusValue !== 'saved'
      ? `Status: ${getStatusLabel(statusValue)}`
      : '',
  ].filter(Boolean);

  return (
    <article className="job-card">
      <div className="job-card-header">
        <div className="job-card-identity">
          <div className="company-avatar" aria-hidden="true">
            {showLogo ? (
              <img
                src={job.logo}
                alt={`${job.company} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>

          <div className="job-card-titles">
            <h2 className="job-title">{job.title}</h2>
            <div className="job-company">{job.company}</div>
          </div>
        </div>

        <button
          type="button"
          className={`bookmark-btn${isSaved ? ' is-saved' : ''}`}
          onClick={() => onToggleSave(job)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
        >
          <BookmarkIcon filled={isSaved} />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {metaParts.length > 0 && (
        <div className="job-meta">
          {metaParts.map((part, index) => (
            <React.Fragment key={`${part}-${index}`}>
              {index > 0 && (
                <span className="meta-dot" aria-hidden="true">
                  ·
                </span>
              )}
              <span className="meta-item">{part}</span>
            </React.Fragment>
          ))}
        </div>
      )}

      {showTracker && onUpdateTracking && (
        <div className="tracker-section" aria-label="Application tracking">
          <div className="tracker-controls-row">
            <div className="tracker-field">
              <label htmlFor={`status-${job.id}`} className="tracker-label">
                Status
              </label>
              <select
                id={`status-${job.id}`}
                className={`tracker-select status-${statusValue}`}
                value={statusValue}
                onChange={(e) => onUpdateTracking(job.id, { status: e.target.value })}
              >
                {JOB_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="tracker-field">
              <label htmlFor={`applied-date-${job.id}`} className="tracker-label">
                Applied date
              </label>
              <input
                id={`applied-date-${job.id}`}
                type="date"
                className="tracker-date-input"
                value={appliedDateValue}
                onChange={(e) => onUpdateTracking(job.id, { appliedDate: e.target.value })}
              />
            </div>
          </div>

          <div className="tracker-notes-field">
            <label htmlFor={`notes-${job.id}`} className="tracker-label">
              Private notes
            </label>
            <textarea
              id={`notes-${job.id}`}
              className="tracker-notes-input"
              rows={2}
              value={notesValue}
              onChange={(e) => onUpdateTracking(job.id, { notes: e.target.value })}
              placeholder="Add recruiter contacts, interview prep, salary expectations, or follow-up reminders..."
            />
          </div>
        </div>
      )}

      {!expanded && job.excerpt && <p className="job-excerpt">{job.excerpt}</p>}

      {expanded && (
        <div className="job-details">
          {job.blocks && job.blocks.length > 0 ? (
            job.blocks.map((block, idx) => {
              if (block.type === 'heading') {
                return (
                  <h3 className="job-detail-heading" key={idx}>
                    {block.text}
                  </h3>
                );
              }
              if (block.type === 'li') {
                return (
                  <p className="job-detail-bullet" key={idx}>
                    • {block.text}
                  </p>
                );
              }
              return (
                <p className="job-detail-paragraph" key={idx}>
                  {block.text}
                </p>
              );
            })
          ) : (
            <p className="job-detail-paragraph">
              No additional description was provided. Use the apply link to view full details on the company page.
            </p>
          )}
        </div>
      )}

      <div className="job-card-footer">
        <button
          type="button"
          className="btn-secondary-action"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? 'Hide details' : 'View details'}
        </button>

        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-apply-link"
          >
            <span>Apply</span>
            <ExternalLinkIcon />
          </a>
        )}
      </div>
    </article>
  );
}
